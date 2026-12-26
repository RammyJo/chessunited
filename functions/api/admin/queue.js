import { scheduleSheetsSync } from '../_sheets.js';
import {proofLink} from '../_payment-proof.js';
import { json, fail, isAdmin, requireAdmin, hasDb, noDb } from '../_utils.js';

/**
 * GET /api/admin/queue — everything waiting on a club officer.
 *
 * Returned in one payload so the dashboard needs a single request:
 *  - members       new memberships, with the printed-ID requests flagged
 *  - registrations tournament entries whose GCash reference needs matching
 *  - orders        merchandise orders to pack and ship
 *  - clubs         partner club submissions plus their tournament listings
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!hasDb(env)) return noDb();
  if (!(await isAdmin(request, env))) return requireAdmin(env);

  try {
    const [members, registrations, orders, clubs, events, clubRegistrations] = await Promise.all([
      env.DB.prepare(
        `SELECT id, member_no, first_name, last_name, email, phone, city, province, division,
                printed_id, gcash_ref, payment_status, status, created_at
           FROM members
          ORDER BY id DESC
          LIMIT 200`,
      ).all(),
      env.DB.prepare(
        `SELECT id, event_slug, full_name, email, phone, division, club, member_no, gcash_ref,
                amount, payment_status, notes, created_at
           FROM registrations
          ORDER BY id DESC
          LIMIT 200`,
      ).all(),
      env.DB.prepare(
        `SELECT id, order_no, full_name, email, phone, ship_address, ship_city, ship_province,
                ship_postcode, ship_country, courier, items_json, subtotal, shipping_note,
                payment_review_note, gcash_ref, payment_method, payment_reference, payment_sender_details, payment_status, fulfilment_status, tracking_no, shipping_fee, total, payment_claimed_at, created_at,
                (SELECT payment_proof_file_id FROM order_payment_proofs WHERE order_id=orders.id AND payment_proof_uploaded_at IS NOT NULL) AS payment_proof_file_id,
                (SELECT payment_proof_uploaded_at FROM order_payment_proofs WHERE order_id=orders.id) AS payment_proof_uploaded_at
           FROM orders
          ORDER BY id DESC
          LIMIT 200`,
      ).all(),
      env.DB.prepare(
        `SELECT id, club_name, city, province, country, meeting_place, meeting_schedule,
                contact_name, contact_email, contact_phone, facebook, notes, status, created_at
           FROM partner_clubs
          ORDER BY id DESC
          LIMIT 200`,
      ).all(),
      env.DB.prepare(
        `SELECT id, partner_club_id, title, event_date, venue, details, status
           FROM partner_events
          ORDER BY id DESC
          LIMIT 200`,
      ).all(),
      env.DB.prepare('SELECT full_name,age,date_of_birth,barangay,city,province,chess_club,chess_level,ranking_source,chess_ranking,tournaments_played,guest_count,guest_names,pending FROM club_registrations ORDER BY id DESC LIMIT 200').all(),
    ]);

    const registrationsOut = (registrations.results ?? []).map((row) => ({
      ...row,
      pendingPayment: row.payment_status === 'pending',
    }));

    const paymentHistory=(await env.DB.prepare('SELECT * FROM payment_review_history ORDER BY id DESC LIMIT 300').all()).results||[];
    const ordersOut = (orders.results ?? []).map((row) => {
      let lines = [];
      try {
        lines = JSON.parse(row.items_json);
      } catch {
        lines = [];
      }
      return { ...row, paymentHistory:paymentHistory.filter(h=>h.kind==='order'&&h.record_id===row.id),paymentProofUrl:proofLink(row), items: lines, items_json: undefined };
    });

    scheduleSheetsSync(context);
    return json({
      ok: true,
      counts: {
        clubRegistrations: clubRegistrations.results?.length ?? 0,
        members: members.results?.length ?? 0,
        membersPrintRequests: (members.results ?? []).filter((row) => row.printed_id).length,
        registrations: registrations.results?.length ?? 0,
        registrationsPending: registrationsOut.filter((row) => row.pendingPayment).length,
        orders: orders.results?.length ?? 0,
        ordersPending: ordersOut.filter((row) => row.payment_status === 'pending').length,
        clubs: clubs.results?.length ?? 0,
        clubsPending: (clubs.results ?? []).filter((row) => row.status === 'pending').length,
      },
      clubRegistrations: clubRegistrations.results ?? [],
      members: members.results ?? [],
      registrations: registrationsOut,
      orders: ordersOut,
      partnerClubs: clubs.results ?? [],
      partnerEvents: events.results ?? [],
    });
  } catch (error) {
    console.error('admin_queue_failed');
    return fail('Could not read the queue.', 500);
  }
}

export async function onRequest({ request }) {
  return fail(`Method ${request.method} is not supported here.`, 405);
}
