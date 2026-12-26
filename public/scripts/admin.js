/* Chess United — club dashboard.
 *
 * Signs in against /api/admin/session, reads everything waiting on a club
 * officer from /api/admin/queue, and moves one record at a time with
 * /api/admin/update. The session lives in an HttpOnly cookie that the server
 * signs, so nothing secret is ever kept in this file or in browser storage.
 *
 * Every row is built with createElement/textContent: the queue carries text
 * typed by members of the public, so it is never treated as markup.
 */
window.CUPage.register('admin',(life)=>{
  'use strict';

  const dashboard = document.querySelector('[data-admin-dashboard]');
  if (!dashboard) return;

  const $ = (selector, ctx = document) => ctx.querySelector(selector);
  const $$ = (selector, ctx = document) => Array.from(ctx.querySelectorAll(selector));

  const signin = $('[data-admin-signin]');
  const signinForm = $('[data-admin-signin-form]');
  const signinStatus = $('[data-admin-status]');
  const reloadButton = $('[data-admin-reload]');
  const signoutButton = $('[data-admin-signout]');
  const panelStatus = $('[data-admin-panel-status]');
  const receiptDialog = $('[data-payment-review]');
  let receiptRows = new Map();

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };

  const td = (...nodes) => {
    const cell = el('td');
    nodes.flat().forEach((node) => {
      if (node === undefined || node === null || node === false) return;
      cell.appendChild(node instanceof Node ? node : document.createTextNode(String(node)));
    });
    return cell;
  };

  const line = (tag, className, text) => (text ? el(tag, className, text) : null);

  const chip = (value) => {
    const good = ['active', 'verified', 'paid', 'approved', 'packed', 'shipped', 'delivered'];
    const bad = ['rejected', 'cancelled', 'needs attention'];
    const tone = value === 'pending' || value === 'new'
      ? 'chip--pending'
      : good.includes(value)
        ? 'chip--good'
        : bad.includes(value)
          ? 'chip--bad'
          : 'chip--neutral';
    return el('span', `chip ${tone}`, value || '—');
  };

  const action = (label, dataset) => {
    const button = el('button', 'btn btn--xs', label);
    button.type = 'button';
    button.setAttribute('data-act', 'update');
    Object.entries(dataset).forEach(([key, value]) => button.setAttribute(`data-${key}`, value));
    return button;
  };

  const actions = (...buttons) => {
    const wrap = el('div', 'cell-actions');
    buttons.filter(Boolean).forEach((button) => wrap.appendChild(button));
    return wrap;
  };

  const peso = (amount) => (amount === null || amount === undefined ? 'Quote' : '₱' + Number(amount).toLocaleString('en-PH'));

  const text = (value, fallback = '—') => (value === null || value === undefined || value === '' ? fallback : String(value));

  const emptyRow = (table, message) => {
    const columns = $$('thead th', table).length || 1;
    const row = el('tr');
    const cell = el('td');
    cell.colSpan = columns;
    cell.appendChild(el('p', 'empty-row', message));
    row.appendChild(cell);
    return row;
  };

  const setStatus = (node, message, tone = 'info') => {
    if (!node) return;
    node.textContent = message || '';
    node.hidden = !message;
    node.className = tone === 'bad' ? 'form-status' : 'form-status form-status--info';
  };

  /* ---------------------------------------------------------------------- */
  /* Rendering                                                              */
  /* ---------------------------------------------------------------------- */

  function filterPayments(){const query=(document.querySelector('[data-payment-search]')?.value||'').toLowerCase(),state=document.querySelector('[data-payment-filter]')?.value||'';for(const row of document.querySelectorAll('[data-queue-body="orders"] tr[data-payment-state]'))row.hidden=!!((state&&state!==row.dataset.paymentState)||(query&&!row.textContent.toLowerCase().includes(query)));}
  document.querySelector('[data-payment-search]')?.addEventListener('input',filterPayments);document.querySelector('[data-payment-filter]')?.addEventListener('change',filterPayments);
  const renderMembers = (body, rows) => {
    if (!rows.length) return body.appendChild(emptyRow(body.closest('table'), 'No memberships yet.'));
    rows.forEach((row) => {
      const tr = el('tr');
      tr.appendChild(td(el('span', 'cell-nowrap', text(row.member_no))));
      tr.appendChild(
        td(
          el('strong', null, `${row.first_name} ${row.last_name}`.trim()),
          line('div', null, row.email),
          line('div', null, row.phone),
        ),
      );
      tr.appendChild(td(text(row.division)));
      tr.appendChild(
        td(
          row.printed_id ? chip('printed') : chip('digital'),
          line('div', 'cell-nowrap', row.printed_id ? row.gcash_ref : ''),
        ),
      );
      tr.appendChild(td(chip(row.status)));
      tr.appendChild(td(el('strong', null, !row.printed_id ? 'Not required' : row.payment_status === 'paid' ? 'Paid' : 'Not paid')));
      tr.appendChild(
        td(actions(
          row.printed_id && action(row.payment_status === 'paid' ? 'Mark not paid' : 'Mark paid', { kind: 'member', id: row.id, payment: row.payment_status === 'paid' ? 'pending' : 'paid' }),
          Object.assign(el('button','btn btn--xs','New private card link'),{type:'button',onclick:async event=>{const button=event.currentTarget;button.disabled=true;try{const r=await life.fetch('/api/admin/member-card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:row.id})});const data=await r.json();if(!r.ok||!data.ok)throw Error(data.error||'Could not issue a link.');const link=el('a',null,'Open private card — keep this link');link.href=data.cardUrl;link.target='_blank';link.rel='noopener noreferrer';button.replaceWith(link);}catch(e){setStatus(panelStatus,e.message,'bad');button.disabled=false;}}}),
          action('Approve', { kind: 'member', id: row.id, status: 'active' }),
          action('Reject', { kind: 'member', id: row.id, status: 'rejected' }),
        )),
      );
      body.appendChild(tr);
    });
    filterPayments();
  };

  const renderRegistrations = (body, rows) => {
    if (!rows.length) return body.appendChild(emptyRow(body.closest('table'), 'No tournament entries yet.'));
    rows.forEach((row) => {
      const tr = el('tr');
      const link = el('a', null, text(row.event_slug));
      link.href = `/events/#${encodeURIComponent(row.event_slug)}`;
      tr.appendChild(td(link, line('div', null, text(row.created_at).slice(0, 10))));
      tr.appendChild(
        td(
          el('strong', null, text(row.full_name)),
          line('div', null, row.email),
          line('div', null, row.phone),
          line('div', null, row.member_no),
        ),
      );
      tr.appendChild(td(text(row.division), line('div', null, row.club)));
      tr.appendChild(td(el('span', 'cell-nowrap', text(row.gcash_ref))));
      tr.appendChild(td(el('span', 'cell-nowrap', peso(row.amount))));
      tr.appendChild(td(chip(row.payment_status==='pending'?(row.payment_review_note?'needs attention':row.payment_claimed_at?'pending':'awaiting payment'):row.payment_status),line('div',null,row.payment_review_note?'Needs attention: '+row.payment_review_note:row.payment_claimed_at?'Pending verification':'')));
      if(row.paymentHistory?.length){const history=el('details'),title=el('summary',null,'Payment history');history.append(title);for(const h of row.paymentHistory)history.append(el('p',null,`${h.created_at.slice(0,10)} · ${h.previous_status} → ${h.new_status} · ${h.previous_reference||'—'} → ${h.new_reference||'—'} ${h.note||''}`));tr.lastElementChild.append(history);}
      tr.appendChild(
        td(actions(
          action('Mark paid', { kind: 'registration', id: row.id, status: 'verified' }),
          action('Mark not paid', { kind: 'registration', id: row.id, status: 'pending' }),
          action('Reject', { kind: 'registration', id: row.id, status: 'rejected' }),
        )),
      );
      body.appendChild(tr);
    });
    filterPayments();
  };

  const renderOrders = (body, rows) => {
    if (!rows.length) return body.appendChild(emptyRow(body.closest('table'), 'No orders yet.'));
    rows.forEach((row) => {
      const tr = el('tr');
      tr.dataset.paymentState=row.payment_status==='pending'?(row.payment_review_note?'attention':row.payment_claimed_at?'review':'awaiting'):row.payment_status;
      tr.appendChild(td(el('span', 'cell-nowrap', text(row.order_no)), line('div', null, text(row.created_at).slice(0, 10))));
      tr.appendChild(
        td(
          el('strong', null, text(row.full_name)),
          line('div', null, row.phone),
          line('div', null, row.email),
        ),
      );

      const items = el('div');
      (row.items || []).forEach((item) => {
        items.appendChild(el('div', null, `${item.quantity} × ${item.name}`));
      });
      tr.appendChild(td(items));

      tr.appendChild(
        td(
          line('div', null, row.ship_address),
          line('div', null, [row.ship_city, row.ship_province, row.ship_postcode].filter(Boolean).join(', ')),
          line('div', null, row.ship_country),
          line('div', null, row.courier === 'pickup' ? 'Pick up — arrange with the customer' : row.courier),
          line('div', null, row.shipping_note),
        ),
      );

      tr.appendChild(td(el('strong', 'cell-nowrap', peso(row.total)), line('div', null, 'Items ' + peso(row.subtotal)), line('div', null, 'Shipping ' + peso(row.shipping_fee)), line('div',null,({gcash:'GCash',rangay:'Rang-Ay Bank',producers:'Producers Bank',paypal:'PayPal','western-union':'Western Union',palawan:'Palawan Express',cebuana:'Cebuana'}[row.payment_method]||row.payment_method||'GCash')),line('div',null,(row.payment_reference||row.gcash_ref)?'Reference: '+(row.payment_reference||row.gcash_ref):''), line('div',null,row.payment_sender_details?'Sender: '+row.payment_sender_details:''),line('div', null, row.payment_claimed_at ? 'Buyer submitted payment for verification' : '')));

      if(row.paymentProofUrl){const proof=el('a','text-link','View payment screenshot');proof.href=row.paymentProofUrl;proof.target='_blank';proof.rel='noopener noreferrer';tr.lastElementChild.appendChild(proof);}

      const tracking = el('input');
      tracking.type = 'text';
      tracking.setAttribute('data-tracking', '');
      tracking.value = row.tracking_no || '';
      tracking.placeholder = 'Tracking no.';
      tracking.hidden = row.courier === 'pickup';
      tracking.setAttribute('aria-label', `Tracking number for order ${row.order_no}`);

      tr.appendChild(td(chip(row.payment_status==='pending'?(row.payment_review_note?'needs attention':row.payment_claimed_at?'pending':'awaiting payment'):row.payment_status),line('div',null,row.payment_review_note?'Needs attention: '+row.payment_review_note:row.payment_claimed_at?'Pending verification':'')));
      if(row.paymentHistory?.length){const history=el('details'),title=el('summary',null,'Payment history');history.append(title);for(const h of row.paymentHistory)history.append(el('p',null,`${h.created_at.slice(0,10)} · ${h.previous_status} → ${h.new_status} · ${h.previous_reference||'—'} → ${h.new_reference||'—'} ${h.note||''}`));tr.lastElementChild.append(history);}
      tr.appendChild(td(chip(row.fulfilment_status), tracking));
      tr.appendChild(
        td(actions(
          action('Mark paid', { kind: 'order', id: row.id, payment: 'paid' }),
          action('Mark not paid', { kind: 'order', id: row.id, payment: 'pending' }),
          row.payment_status==='pending' && action('Request correction', {kind:'order',id:row.id,review:'true'}),
          row.payment_status==='paid' && action('Record completed refund', {kind:'order',id:row.id,payment:'refunded'}),
          action(row.courier === 'pickup' ? 'Ready for pickup' : 'Packed', { kind: 'order', id: row.id, fulfilment: 'packed' }),
          row.courier !== 'pickup' && action('Shipped', { kind: 'order', id: row.id, fulfilment: 'shipped', tracking: 'true' }),
          action(row.courier === 'pickup' ? 'Collected' : 'Delivered', { kind: 'order', id: row.id, fulfilment: 'delivered' }),
          action('Cancel', { kind: 'order', id: row.id, fulfilment: 'cancelled' }),
        )),
      );
      body.appendChild(tr);
    });
    filterPayments();
  };

  const renderClubs = (body, rows) => {
    if (!rows.length) return body.appendChild(emptyRow(body.closest('table'), 'No partner club submissions yet.'));
    rows.forEach((row) => {
      const tr = el('tr');
      tr.appendChild(td(el('strong', null, text(row.club_name)), line('div', null, row.notes)));
      tr.appendChild(td([row.city, row.province, row.country].filter(Boolean).join(', ')));
      tr.appendChild(td(line('div', null, row.meeting_place), line('div', null, row.meeting_schedule)));
      tr.appendChild(
        td(
          line('div', null, row.contact_name),
          line('div', null, row.contact_email),
          line('div', null, row.contact_phone),
          line('div', null, row.facebook),
        ),
      );
      tr.appendChild(td(chip(row.status)));
      tr.appendChild(
        td(actions(
          action('Approve', { kind: 'partner-club', id: row.id, status: 'approved' }),
          action('Reject', { kind: 'partner-club', id: row.id, status: 'rejected' }),
        )),
      );
      body.appendChild(tr);
    });
    filterPayments();
  };

  const renderEvents = (body, rows) => {
    if (!rows.length) return body.appendChild(emptyRow(body.closest('table'), 'No partner tournament listings yet.'));
    rows.forEach((row) => {
      const tr = el('tr');
      tr.appendChild(td(el('strong', null, text(row.title)), line('div', null, row.details)));
      tr.appendChild(td(text(row.partner_club_id)));
      tr.appendChild(td(el('span', 'cell-nowrap', text(row.event_date))));
      tr.appendChild(td(text(row.venue)));
      tr.appendChild(td(chip(row.status)));
      tr.appendChild(
        td(actions(
          action('Approve', { kind: 'partner-event', id: row.id, status: 'approved' }),
          action('Reject', { kind: 'partner-event', id: row.id, status: 'rejected' }),
        )),
      );
      body.appendChild(tr);
    });
    filterPayments();
  };

  const renderClubRegistrations = (body,rows) => {
    if(!body)return;body.replaceChildren();if(!rows.length){body.appendChild(emptyRow(body.closest('table'),'No club registrations yet.'));return;}
    for(const row of rows){const tr=el('tr');tr.append(td(row.full_name),td(row.age+' · '+row.date_of_birth),td(row.barangay),td(row.city+', '+row.province),td(row.chess_club+' · '+row.chess_level),td(row.ranking_source==='Unrated'?'Unrated':row.ranking_source+': '+row.chess_ranking),td(row.tournaments_played),td(row.guest_count+' · '+(row.guest_names||'Coming alone')),td(row.pending?'Queued':'Saved'));body.appendChild(tr);}
  };
  const renderStats = (counts) => {
    const pairs = [
      ['clubRegistrations', 'Club registrations'],
      ['members', 'Existing cards'],
      ['membersPrintRequests', 'Printed IDs requested'],
      ['registrations', 'Tournament entries'],
      ['registrationsPending', 'Entries to verify'],
      ['orders', 'Orders'],
      ['ordersPending', 'Orders to check'],
      ['clubs', 'Partner clubs'],
      ['clubsPending', 'Clubs to review'],
    ];
    const grid = $('[data-admin-stats]');
    if (!grid) return;
    grid.textContent = '';
    pairs.forEach(([key, label]) => {
      const card = el('article', 'admin-stat');
      card.appendChild(el('span', null, label));
      card.appendChild(el('strong', null, counts[key] ?? 0));
      grid.appendChild(card);
    });
  };

  const render = (payload) => {
    document.querySelectorAll('[data-queue-body]').forEach(body=>body.replaceChildren());
    receiptRows = new Map([
      ...(payload.orders||[]).map(row=>['order:'+row.id,{number:row.order_no,name:row.full_name,amount:row.total,reference:row.payment_reference||row.gcash_ref,provider:row.payment_method,sender:row.payment_sender_details,proofUrl:row.paymentProofUrl}]),
      ...(payload.registrations||[]).map(row=>['registration:'+row.id,{number:row.event_slug,name:row.full_name,amount:row.amount,reference:row.gcash_ref}]),
      ...(payload.members||[]).map(row=>['member:'+row.id,{number:row.member_no,name:[row.first_name,row.last_name].join(' '),amount:row.printed_id?200:0,reference:row.gcash_ref}]),
    ]);
    renderStats(payload.counts || {});
    renderClubRegistrations($('[data-queue-body="club-registrations"]'),payload.clubRegistrations||[]);
    renderMembers($('[data-queue-body="members"]'), payload.members || []);
    renderRegistrations($('[data-queue-body="registrations"]'), payload.registrations || []);
    renderOrders($('[data-queue-body="orders"]'), payload.orders || []);
    renderClubs($('[data-queue-body="clubs"]'), payload.partnerClubs || []);
    renderEvents($('[data-queue-body="events"]'), payload.partnerEvents || []);
  };

  /* ---------------------------------------------------------------------- */
  /* Loading                                                                */
  /* ---------------------------------------------------------------------- */

  const sheetsStatus = $('[data-sheets-status]');
  const sheetsButton = $('[data-sheets-sync]');
  const sheetsCheck = $('[data-sheets-check]');
  const refreshSheets = async (sync = false, check = false) => {
    if (!sheetsStatus || !sheetsButton || sheetsButton.disabled) return;
    sheetsButton.disabled = true;
    if (sheetsCheck) sheetsCheck.disabled = true;
    if (sync) sheetsStatus.textContent = 'Syncing payments and saved records with Google Sheets…';
    try {
      let checked = 0;
      for (let batch = 0; batch < (sync ? 20 : 1); batch++) {
        const response = await life.fetch('/api/admin/sheets' + (check ? '?check=1' : ''), { method: sync || check ? 'POST' : 'GET', ...(sync || check ? {headers:{'Content-Type':'application/json'},body:'{}'} : {}) });
        const status = await response.json();
        if (!response.ok || !status.ok) throw new Error();
        if (!status.configured) {
          sheetsStatus.textContent = 'Google Sheets needs its service-account credential. Your orders and registrations are safely saved.';
          break;
        }
        if (check && status.result?.verified) {
          sheetsStatus.textContent = 'Connected. Club registrations, tournament entries, orders and existing memberships are ready. Select Sync now to copy any waiting records.';
          break;
        }
        checked += status.result?.checked || 0;
        const issue = status.result?.issue || status.lastError;
        sheetsStatus.textContent = `${status.pending} waiting to sync. ${status.lastSynced ? 'Last copied: ' + status.lastSynced + ' UTC.' : 'No records copied yet.'}${issue ? ' Sync needs attention (' + issue + '). Records remain saved; retry after resolving the connection.' : ''}`;
        if(status.schedule){
          const schedule=status.schedule;
          sheetsStatus.textContent+=' '+(schedule.healthy?'Automatic sync is running every five minutes.':schedule.lastTick?'Automatic sync needs attention; use Sync now.':'Automatic sync is waiting for its first scheduled run.');
        }
        if (!sync || issue || status.result?.busy || (!status.pending && checked >= status.total) || (!status.result?.processed && !status.result?.checked) || dashboard.hidden) break;
      }
    } catch {
      sheetsStatus.textContent = 'Could not check Google Sheets. Your saved orders and entries are unaffected.';
    } finally { sheetsButton.disabled = false; if (sheetsCheck) sheetsCheck.disabled = false; }
  };
  if (sheetsCheck) sheetsCheck.addEventListener('click', () => refreshSheets(false, true));
  if (sheetsButton) sheetsButton.addEventListener('click', async () => { await refreshSheets(true); await load(); });

  const load = async () => {
    setStatus(panelStatus, 'Loading the queue…');
    try {
      const response = await life.fetch('/api/admin/queue', { headers: { accept: 'application/json' } });
      const payload = await response.json().catch(() => null);
      if(response.status===401){showSignin('Your session has expired. Please sign in again.');return;}
      if (!response.ok || !payload || payload.ok === false) {
        setStatus(panelStatus, (payload && payload.error) || 'Could not read the queue.', 'bad');
        return;
      }
      render(payload);
      await refreshSheets();
      setStatus(panelStatus, '');
    } catch {
      setStatus(panelStatus, 'Could not reach the club’s server.', 'bad');
    }
  };

  const showDashboard = () => {
    if (signin) signin.hidden = true;
    dashboard.hidden = false;
    load();
  };

  const showSignin = (message) => {
    dashboard.hidden = true;
    if (signin) signin.hidden = false;
    setStatus(signinStatus, message || '');
  };

  /* ---------------------------------------------------------------------- */
  /* Sign in / out                                                          */
  /* ---------------------------------------------------------------------- */

  if (signinForm) {
    signinForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = $('[type="submit"]', signinForm);
      if (button) button.disabled = true;
      setStatus(signinStatus, 'Signing in…');
      try {
        const response = await life.fetch('/api/admin/session', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ token: signinForm.elements.token.value.trim() }),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload || payload.ok === false) {
          setStatus(signinStatus, (payload && payload.error) || 'That token was not accepted.', 'bad');
          return;
        }
        signinForm.reset();
        showDashboard();
      } catch {
        setStatus(signinStatus, 'Could not reach the club’s server.', 'bad');
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  if (signoutButton) {
    signoutButton.addEventListener('click', async () => {
      try{const response=await life.fetch('/api/admin/session',{method:'DELETE'});if(!response.ok)throw Error();showSignin('Signed out.');}catch{setStatus(panelStatus,'Could not sign out. Check your connection and try again.','bad');}
    });
  }

  if (reloadButton) reloadButton.addEventListener('click', load);

  /* ---------------------------------------------------------------------- */
  /* Move a record forward                                                  */
  /* ---------------------------------------------------------------------- */

  dashboard.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-act="update"]');
    if (!button) return;

    const body = {
      kind: button.getAttribute('data-kind'),
      id: Number(button.getAttribute('data-id')),
    };
    const status = button.getAttribute('data-status');
    const payment = button.getAttribute('data-payment');
    const fulfilment = button.getAttribute('data-fulfilment');
    if(button.getAttribute('data-review')==='true'){const note=prompt('Explain what the customer must correct. They will see this on their private link.');if(!note||note.trim().length<5)return;body.action='request-correction';body.note=note.trim();}
    if(payment==='refunded'&&!confirm('Has the refund already reached the customer? This records the refund and does not send money.'))return;
    if (status) body.status = status;
    if (payment) body.paymentStatus = payment;
    if (fulfilment) body.fulfilmentStatus = fulfilment;
    if (button.getAttribute('data-tracking') === 'true') {
      const row = button.closest('tr');
      const input = row ? $('[data-tracking]', row) : null;
      body.trackingNo = input ? input.value.trim() : '';
    }

    if(payment==='paid'||(body.kind==='registration'&&status==='verified')){
      const receipt=receiptRows.get(body.kind+':'+body.id);
      if(!receipt||!receiptDialog)return;
      const details=$('[data-receipt-details]',receiptDialog);details.replaceChildren();
      for(const [label,value]of [['Record',receipt.number],['Customer',receipt.name],['Expected amount',peso(receipt.amount)],['Payment method',({gcash:'GCash',rangay:'Rang-Ay Bank',producers:'Producers Bank',paypal:'PayPal','western-union':'Western Union',palawan:'Palawan Express',cebuana:'Cebuana'}[receipt.provider]||'GCash')],['Payment reference',receipt.reference||'Not provided — match the payment with the customer'],['Remittance sender',receipt.sender||'Not applicable']]){
        details.append(el('dt',null,label),el('dd',null,value));
      }
      if(/^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]+\/view$/.test(receipt.proofUrl||'')){const link=el('a','text-link','Review payment screenshot');link.href=receipt.proofUrl;link.target='_blank';link.rel='noopener noreferrer';const value=el('dd');value.append(link);details.append(el('dt',null,'Payment screenshot'),value);}
      button.disabled=true;receiptDialog.returnValue='';
      const confirmed=await new Promise(resolve=>{receiptDialog.addEventListener('close',()=>resolve(receiptDialog.returnValue==='received'),{once:true});receiptDialog.showModal();});
      button.disabled=false;if(!confirmed)return;
    }

    button.disabled = true;
    setStatus(panelStatus, 'Saving…');
    try {
      const response = await life.fetch('/api/admin/update', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload || payload.ok === false) {
        setStatus(panelStatus, (payload && payload.error) || 'That change was not saved.', 'bad');
        return;
      }
      await load();
    } catch {
      setStatus(panelStatus, 'Could not reach the club’s server.', 'bad');
    } finally {
      button.disabled = false;
    }
  });

  /* ---------------------------------------------------------------------- */
  /* Start                                                                  */
  /* ---------------------------------------------------------------------- */

  (async () => {
    try {
      const response = await life.fetch('/api/admin/session', { headers: { accept: 'application/json' } });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload) {
        showSignin('The dashboard is not available right now.');
        return;
      }
      if (!payload.configured) {
        showSignin('The dashboard is not configured: no ADMIN_TOKEN secret is set on the host.');
        return;
      }
      if (payload.signedIn) showDashboard();
      else showSignin('');
    } catch {
      showSignin('Could not reach the club’s server.');
    }
  })();
});
