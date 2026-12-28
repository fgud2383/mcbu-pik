/* ==========================================================================
   MCBÜ PİK Portalı v3.0 — Genişletilmiş Modüller (js/modules-v3.js)
   Takvim/ICS, Waitlist, Geri Bildirim, Anket, Wiki, MECHATHON, Milestone,
   Alumni, Bildirim/KVKK Self-Servis ve Sadece Üst Yönetim Modülleri
   ========================================================================== */

(function (global) {
  let hubSubTab = 'wiki';
  let wikiQuery = '';
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth(); // 0..11
  let selectedCalDay = '';
  let talentQuery = '';
  let talentDept = 'all';
  let talentMinEvents = 0;

  // ========================================================================
  // 1. AYLIK TAKVİM & RFC 5545 TOPLU .ICS ABONELİĞİ
  // ========================================================================
  function downloadFullClubIcs(ctx) {
    const upcoming = (ctx.state.events || []).filter((e) => !ctx.isPastEvent(e));
    if (!upcoming.length) return ctx.showToast('Takvime eklenecek yaklaşan etkinlik bulunmuyor.');
    const fmt = (isoDate, timeStr) => {
      const d = (isoDate || '').replace(/-/g, '');
      const t = ((timeStr || '12:00').replace(':', '') + '00').slice(0, 6);
      return `${d}T${t}`;
    };
    const vevents = upcoming.map((ev) => {
      const start = fmt(ev.date, ev.time);
      const endHour = String(Math.min(23, (parseInt((ev.time || '12:00').split(':')[0], 10) || 12) + 2)).padStart(2, '0');
      const endMin = (ev.time || '12:00').split(':')[1] || '00';
      const end = fmt(ev.date, `${endHour}:${endMin}`);
      const clean = (s) => String(s || '').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
      return [
        'BEGIN:VEVENT',
        `UID:${ev.id}@mcbupik.org`,
        `DTSTART:${start}`,
        `DTEND:${end}`,
        `SUMMARY:${clean(ev.title)}`,
        `DESCRIPTION:${clean(ev.description)}`,
        `LOCATION:${clean(ev.location)}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT60M',
        'ACTION:DISPLAY',
        `DESCRIPTION:MCBÜ PİK Etkinlik Hatırlatması: ${clean(ev.title)}`,
        'END:VALARM',
        'END:VEVENT'
      ].join('\r\n');
    }).join('\r\n');

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MCBU PIK//Portal v3.0//TR',
      'X-WR-CALNAME:MCBÜ PİK Kulüp Takvimi',
      vevents,
      'END:VCALENDAR'
    ].join('\r\n');
    ctx.downloadFile('mcbu-pik-takvim.ics', ics, 'text/calendar;charset=utf-8;');
    ctx.showToast('Tüm yaklaşan etkinlikler .ics takvim dosyası olarak indirildi! 📅');
  }

  function renderEventsCalendar(ctx, visibleEvents) {
    const first = new Date(calYear, calMonth, 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const startOffset = (first.getDay() + 6) % 7; // Pazartesi = 0
    const monthLabel = first.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
    const byDate = {};
    visibleEvents.forEach((ev) => {
      if (!ev.date) return;
      byDate[ev.date] = byDate[ev.date] || [];
      byDate[ev.date].push(ev);
    });

    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push('<div class="cal-cell empty"></div>');
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const evs = byDate[iso] || [];
      const isSelected = selectedCalDay === iso;
      cells.push(`
        <button type="button" class="cal-cell ${evs.length ? 'has-events' : ''} ${isSelected ? 'selected' : ''}" data-cal-day="${iso}">
          <span class="cal-day-num">${d}</span>
          ${evs.length ? `<div class="cal-dots">${evs.slice(0, 3).map(() => `<span class="cal-dot"></span>`).join('')}</div>` : ''}
        </button>`);
    }

    const dayEvents = selectedCalDay ? (byDate[selectedCalDay] || []) : [];

    return `
      <div class="card" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <button type="button" class="btn btn-secondary btn-sm" id="cal-prev-month">← Önceki</button>
          <strong style="font-size:0.96rem;text-transform:capitalize">${ctx.escapeHtml(monthLabel)}</strong>
          <button type="button" class="btn btn-secondary btn-sm" id="cal-next-month">Sonraki →</button>
        </div>
        <div class="cal-weekdays"><span>Pzt</span><span>Sal</span><span>Çar</span><span>Per</span><span>Cum</span><span>Cmt</span><span>Paz</span></div>
        <div class="cal-grid">${cells.join('')}</div>
      </div>
      ${selectedCalDay ? `
        <div style="margin-bottom:10px;font-size:0.84rem;font-weight:700">📅 ${ctx.formatDateTR(selectedCalDay)} Etkinlikleri (${dayEvents.length})</div>
        <div class="grid-2">${dayEvents.map((e) => ctx.renderEventCard(e)).join('') || `<div class="empty-state">Bu tarihte etkinlik yok.</div>`}</div>
      ` : `<div style="font-size:0.8rem;color:var(--text-muted);text-align:center">Etkinlikleri görmek için işaretli bir güne dokunun.</div>`}
    `;
  }

  function bindCalendarControls(ctx) {
    document.getElementById('cal-prev-month')?.addEventListener('click', () => {
      calMonth -= 1;
      if (calMonth < 0) { calMonth = 11; calYear -= 1; }
      selectedCalDay = '';
      ctx.renderCurrentView();
    });
    document.getElementById('cal-next-month')?.addEventListener('click', () => {
      calMonth += 1;
      if (calMonth > 11) { calMonth = 0; calYear += 1; }
      selectedCalDay = '';
      ctx.renderCurrentView();
    });
    document.querySelectorAll('[data-cal-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCalDay = btn.getAttribute('data-cal-day');
        ctx.renderCurrentView();
      });
    });
  }

  // ========================================================================
  // 2. ETKİNLİK YEDEK LİSTE (WAITLIST) YÖNETİMİ & GERİ BİLDİRİM MODALI
  // ========================================================================
  function openWaitlistModal(ctx, ev) {
    if (!ctx.isClubStaff()) return ctx.showToast('Yedek listeyi yalnızca Yetkili ve Üst Yönetim yönetebilir.');
    const waitRows = ((ctx.state.v3 && ctx.state.v3.waitlist) || []).filter((w) => w.event_id === ev.id);
    const attendees = (ev.attendees || []).map((uid) => ctx.state.users.find((u) => u.id === uid)).filter(Boolean);

    ctx.openModal(`Asıl & Yedek Liste — ${ev.title}`, `
      <div class="return-summary-bar" style="grid-template-columns:1fr 1fr;margin-bottom:12px">
        <div class="return-stat-box"><strong>${attendees.length} / ${ev.capacity}</strong><span>Asıl Kontenjan</span></div>
        <div class="return-stat-box"><strong>${waitRows.length} / ${ev.waitlistCapacity || 0}</strong><span>Yedek Kontenjan</span></div>
      </div>
      <div style="font-size:0.8rem;font-weight:800;margin-bottom:6px">⏳ Yedek Sırası (FIFO)</div>
      <div class="attendance-list" style="margin-bottom:12px">
        ${waitRows.length ? waitRows.map((w, idx) => {
          const u = ctx.state.users.find((x) => x.id === w.user_id);
          return `
            <div class="attendance-row">
              <div><strong>#${idx + 1} ${ctx.escapeHtml(u ? u.name : 'Üye')}</strong><div style="font-size:0.74rem;color:var(--text-muted)">${ctx.escapeHtml(u ? u.department : '')}</div></div>
              <div style="display:flex;gap:5px">
                <button type="button" class="btn btn-primary btn-sm" data-wl-promote="${w.user_id}">↑ Asıla Al</button>
                <button type="button" class="btn btn-danger btn-sm" data-wl-remove="${w.id}">Çıkar</button>
              </div>
            </div>`;
        }).join('') : `<div class="empty-state" style="padding:14px">Yedek sırada bekleyen üye yok.</div>`}
      </div>
    `);

    document.querySelectorAll('[data-wl-promote]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-wl-promote');
        const nextAtt = Array.from(new Set([...(ev.attendees || []), uid]));
        await ctx.sb.from('events').update({ attendees: nextAtt }).eq('id', ev.id);
        await ctx.sb.from('event_waitlist').delete().eq('event_id', ev.id).eq('user_id', uid);
        await ctx.syncFromCloud();
        ctx.renderCurrentView();
        const updated = ctx.state.events.find((e) => e.id === ev.id);
        if (updated) openWaitlistModal(ctx, updated);
        ctx.showToast('Üye asıl listeye yükseltildi! ✓');
      });
    });

    document.querySelectorAll('[data-wl-remove]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await ctx.sb.from('event_waitlist').delete().eq('id', btn.getAttribute('data-wl-remove'));
        await ctx.syncFromCloud();
        ctx.renderCurrentView();
        const updated = ctx.state.events.find((e) => e.id === ev.id);
        if (updated) openWaitlistModal(ctx, updated);
      });
    });
  }

  function openEventFeedbackModal(ctx, ev) {
    const me = ctx.currentUser();
    const isAdmin = ctx.isSiteAdmin();
    const isStaff = ctx.isClubStaff();
    const allFb = ((ctx.state.v3 && ctx.state.v3.eventFeedback) || []).filter((f) => f.event_id === ev.id);
    const myFb = allFb.find((f) => f.user_id === me.id);
    const attended = (ev.attendees || []).includes(me.id) || !!ctx.getUserEventWaiver(ev.id, me.id);
    const avg = allFb.length ? (allFb.reduce((a, f) => a + Number(f.rating || 0), 0) / allFb.length).toFixed(1) : '-';

    ctx.openModal(`⭐ Etkinlik Değerlendirme — ${ev.title}`, `
      <div class="return-summary-bar" style="grid-template-columns:1fr 1fr;margin-bottom:12px">
        <div class="return-stat-box"><strong>⭐ ${avg} / 5</strong><span>Ortalama Puan</span></div>
        <div class="return-stat-box"><strong>${allFb.length}</strong><span>Değerlendirme</span></div>
      </div>

      ${myFb ? `
        <div class="alert-box alert-success" style="margin-bottom:12px">✓ Bu etkinlik için ${myFb.rating}/5 yıldız değerlendirmenizi gönderdiniz. Teşekkürler!</div>
      ` : attended ? `
        <form id="v3-ev-fb-form" style="margin-bottom:14px">
          <div class="form-group">
            <label class="form-label">Puanınız (1–5 Yıldız) *</label>
            <select name="rating" class="form-select" required>
              <option value="5">⭐⭐⭐⭐⭐ (5 - Mükemmel)</option>
              <option value="4">⭐⭐⭐⭐ (4 - Çok İyi)</option>
              <option value="3">⭐⭐⭐ (3 - Orta)</option>
              <option value="2">⭐⭐ (2 - Geliştirilmeli)</option>
              <option value="1">⭐ (1 - Zayıf)</option>
            </select>
          </div>
          <div class="form-group"><label class="form-label">Beğenilen Yanlar (Artılar)</label><textarea name="pros" class="form-textarea" rows="2" placeholder="En çok neleri beğendiniz?"></textarea></div>
          <div class="form-group"><label class="form-label">Geliştirilebilir Yanlar (Eksiler)</label><textarea name="cons" class="form-textarea" rows="2" placeholder="Bir dahaki etkinlikte neyi iyileştirebiliriz?"></textarea></div>
          <label class="perm-item" style="margin-bottom:10px"><input type="checkbox" name="anon" value="1" /><span>İsmimi gizle (Anonim olarak gönder)</span></label>
          <button type="submit" class="btn btn-primary btn-full">⭐ Değerlendirmeyi Gönder</button>
        </form>
      ` : `<div class="alert-box alert-info" style="margin-bottom:12px">Değerlendirme yalnızca bu etkinliğe katılan üyeler tarafından gönderilebilir.</div>`}

      ${isStaff && allFb.length ? `
        <div style="border-top:1px solid var(--border);padding-top:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <strong style="font-size:0.84rem">${isAdmin ? 'Tam Geri Bildirim Raporu (Üst Yönetim)' : 'Anonim Geri Bildirim Özeti (Yetkili)'}</strong>
            ${isAdmin ? `<button type="button" id="v3-fb-csv" class="btn btn-secondary btn-sm">📥 CSV</button>` : ''}
          </div>
          ${allFb.map((f) => {
            const u = ctx.state.users.find((x) => x.id === f.user_id);
            const authorLabel = isAdmin ? (f.is_anonymous ? `Anonim (${u ? u.name : 'Üye'})` : (u ? u.name : 'Üye')) : 'Anonim Katılımcı';
            return `
              <div class="survey-comment-item">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong>${ctx.escapeHtml(authorLabel)} • ⭐ ${f.rating}/5</strong>
                  ${isAdmin ? `<button type="button" class="link-btn" style="color:var(--danger)" data-del-fb="${f.id}">Sil</button>` : ''}
                </div>
                ${f.pros ? `<div style="font-size:0.78rem;color:var(--success);margin-top:3px">+ ${ctx.escapeHtml(f.pros)}</div>` : ''}
                ${f.cons ? `<div style="font-size:0.78rem;color:var(--warning);margin-top:2px">− ${ctx.escapeHtml(f.cons)}</div>` : ''}
              </div>`;
          }).join('')}
        </div>
      ` : ''}
    `);

    document.getElementById('v3-ev-fb-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const { error } = await ctx.sb.from('event_feedback').insert({
        event_id: ev.id,
        user_id: me.id,
        rating: Number(fd.get('rating')) || 5,
        pros: fd.get('pros').toString().trim(),
        cons: fd.get('cons').toString().trim(),
        is_anonymous: fd.get('anon') === '1'
      });
      if (error) return ctx.showToast('Gönderilemedi: ' + error.message);
      await ctx.syncFromCloud();
      openEventFeedbackModal(ctx, ev);
      ctx.showToast('Geri bildiriminiz kaydedildi! ⭐');
    });

    document.querySelectorAll('[data-del-fb]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!isAdmin) return;
        await ctx.sb.from('event_feedback').delete().eq('id', btn.getAttribute('data-del-fb'));
        await ctx.syncFromCloud();
        openEventFeedbackModal(ctx, ev);
      });
    });

    document.getElementById('v3-fb-csv')?.addEventListener('click', () => {
      const headers = ['Etkinlik', 'Uye', 'Anonim', 'Puan', 'Artilar', 'Eksiler'];
      const rows = allFb.map((f) => {
        const u = ctx.state.users.find((x) => x.id === f.user_id);
        return [ev.title, u ? u.name : 'Uye', f.is_anonymous ? 'Evet' : 'Hayir', f.rating, f.pros, f.cons];
      });
      const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
      ctx.downloadFile(`geri-bildirim-${ev.id}.csv`, csv, 'text/csv;charset=utf-8;');
    });
  }

  // ========================================================================
  // 3. KÜTÜPHANE, FİKİR PAZARI, YARIŞMA MİLESTONE, ANKETLER & MEZUN AĞI
  // ========================================================================
  let wikiFilterMode = 'all';

  function renderHubView(ctx) {
    const v3 = ctx.state.v3 || {};
    const wikiCount = (v3.wiki || []).length;
    const pitchCount = (v3.pitches || []).length;
    const msCount = (v3.milestones || []).length;
    const pollCount = (v3.polls || []).filter((p) => !p.is_closed).length;
    const careerCount = (v3.careers || []).length;

    return `
      <div class="section-header">
        <div>
          <h2 class="section-title">${ctx.t('hub_title', '📚 Bilgi, Fikir, Yarışma & Mezun Ağı')}</h2>
          <p style="font-size:0.8rem;color:var(--text-muted)">${ctx.t('hub_sub', 'Teknik Wiki, MECHATHON Fikir Pazarı, Liderlik Tablosu, Canlı Anketler ve Alumni Kariyer Panosu')}</p>
        </div>
      </div>

      <div class="sub-tabs">
        <button type="button" class="sub-tab ${hubSubTab === 'wiki' ? 'active' : ''}" data-hubsub="wiki">📚 Teknik Wiki (${wikiCount})</button>
        <button type="button" class="sub-tab ${hubSubTab === 'leaderboard' ? 'active' : ''}" data-hubsub="leaderboard">🏆 Liderlik & Rozetler</button>
        <button type="button" class="sub-tab ${hubSubTab === 'pitches' ? 'active' : ''}" data-hubsub="pitches">💡 Fikir & MECHATHON (${pitchCount})</button>
        <button type="button" class="sub-tab ${hubSubTab === 'milestones' ? 'active' : ''}" data-hubsub="milestones">🏁 Milestone (${msCount})</button>
        <button type="button" class="sub-tab ${hubSubTab === 'polls' ? 'active' : ''}" data-hubsub="polls">📊 Anketler (${pollCount})</button>
        <button type="button" class="sub-tab ${hubSubTab === 'alumni' ? 'active' : ''}" data-hubsub="alumni">🎓 Mezun & Kariyer (${careerCount})</button>
      </div>

      ${hubSubTab === 'wiki' ? renderWikiTab(ctx) : ''}
      ${hubSubTab === 'leaderboard' && global.PikModulesV4 ? global.PikModulesV4.renderLeaderboardView(ctx) : ''}
      ${hubSubTab === 'pitches' ? renderPitchesTab(ctx) : ''}
      ${hubSubTab === 'milestones' ? renderMilestonesTab(ctx) : ''}
      ${hubSubTab === 'polls' ? renderPollsTab(ctx) : ''}
      ${hubSubTab === 'alumni' ? renderAlumniTab(ctx) : ''}
    `;
  }

  function renderWikiTab(ctx) {
    const me = ctx.currentUser();
    const myProg = (ctx.state.v4?.knowledgeProgress || []).filter((p) => p.user_id === me.id);
    const progMap = Object.fromEntries(myProg.map((p) => [p.resource_id, p]));
    const list = ((ctx.state.v3 && ctx.state.v3.wiki) || []).filter((w) => {
      const q = wikiQuery.trim().toLowerCase();
      const qOk = !q || w.title.toLowerCase().includes(q) || w.category.toLowerCase().includes(q) || (w.summary || '').toLowerCase().includes(q);
      if (!qOk) return false;
      const pr = progMap[w.id];
      if (wikiFilterMode === 'fav') return Boolean(pr?.is_favorite);
      if (wikiFilterMode === 'done') return Boolean(pr?.is_completed);
      return true;
    });
    const isStaff = ctx.isClubStaff();
    const isAdmin = ctx.isSiteAdmin();

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <div class="search-box" style="flex:1;margin:0"><input type="search" id="v3-wiki-search" placeholder="Yapay Zeka, Prompt, SolidWorks, Altium, Arduino, ESP32, Mantık Devreleri ara..." value="${ctx.escapeHtml(wikiQuery)}" /></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${isStaff ? `<button type="button" class="btn btn-secondary btn-sm" id="v4-btn-upload-wiki-pdf">📄 + PDF Yükle</button>` : ''}
          ${isStaff ? `<button type="button" class="btn btn-primary btn-sm" id="v3-btn-add-wiki">+ Link Ekle</button>` : ''}
        </div>
      </div>
      <div class="filter-row" style="margin-bottom:10px">
        <button type="button" class="chip ${wikiFilterMode === 'all' ? 'active' : ''}" data-wiki-fmode="all">📚 Tümü</button>
        <button type="button" class="chip ${wikiFilterMode === 'fav' ? 'active' : ''}" data-wiki-fmode="fav">⭐ Favorilerim (${myProg.filter((p) => p.is_favorite).length})</button>
        <button type="button" class="chip ${wikiFilterMode === 'done' ? 'active' : ''}" data-wiki-fmode="done">✅ Tamamladıklarım (${myProg.filter((p) => p.is_completed).length})</button>
      </div>
      <div class="grid-2">
        ${list.length ? list.map((w) => {
          const safeUrl = ctx.safeExternalUrl(w.external_url);
          const pr = progMap[w.id] || {};
          return `
            <article class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                <div style="display:flex;gap:5px;flex-wrap:wrap">
                  ${w.is_pinned ? `<span class="badge badge-amber">📌 Sabit</span>` : ''}
                  ${pr.is_completed ? `<span class="badge badge-green">✅ Tamamlandı</span>` : ''}
                  <span class="badge badge-blue">${ctx.escapeHtml(w.category)}</span>
                  <span class="badge badge-gray">${ctx.escapeHtml(w.resource_type)}</span>
                </div>
                ${isAdmin ? `<button type="button" class="link-btn" style="color:var(--danger)" data-del-wiki="${w.id}">Sil</button>` : ''}
              </div>
              <h3 style="font-size:0.98rem;font-weight:800;margin-bottom:4px">${ctx.escapeHtml(w.title)}</h3>
              <p style="font-size:0.82rem;color:var(--text-secondary);line-height:1.5;margin-bottom:8px">${ctx.escapeHtml(w.summary || w.content_md || '')}</p>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${safeUrl ? `<a href="${ctx.escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">🔗 Kaynağı Aç</a>` : ''}
                <button type="button" class="btn ${pr.is_favorite ? 'btn-primary' : 'btn-outline'} btn-sm" data-v4-wiki-fav="${w.id}">${pr.is_favorite ? '⭐ Favori' : '☆ Favori'}</button>
                <button type="button" class="btn ${pr.is_completed ? 'btn-primary' : 'btn-outline'} btn-sm" data-v4-wiki-done="${w.id}">${pr.is_completed ? '✅ Tamamlandı' : '✓ Tamamladım'}</button>
                ${isAdmin ? `<button type="button" class="btn btn-outline btn-sm" data-pin-wiki="${w.id}">${w.is_pinned ? 'Sabiti Kaldır' : '📌 Sabitle'}</button>` : ''}
              </div>
            </article>`;
        }).join('') : `<div class="empty-state" style="grid-column:1/-1">Eşleşen eğitim kaynağı bulunamadı.</div>`}
      </div>`;
  }

  function renderPitchesTab(ctx) {
    const v3 = ctx.state.v3 || {};
    const pitches = v3.pitches || [];
    const apps = v3.pitchApps || [];
    const scores = v3.mechathonScores || [];
    const me = ctx.currentUser();
    const isStaff = ctx.isClubStaff();
    const isAdmin = ctx.isSiteAdmin();

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <div style="font-size:0.82rem;color:var(--text-secondary)">MECHATHON & Kulüp Fikir Pazarı — proje fikri aç, ekip kur, jüri puanlarını takip et</div>
        <div style="display:flex;gap:6px">
          ${isAdmin && scores.length ? `<button type="button" class="btn btn-secondary btn-sm" id="v3-btn-scores-csv">📊 Jüri Skor CSV</button>` : ''}
          <button type="button" class="btn btn-primary btn-sm" id="v3-btn-new-pitch">+ Fikir / Proje Aç</button>
        </div>
      </div>
      <div class="grid-2">
        ${pitches.length ? pitches.map((p) => {
          const author = ctx.state.users.find((u) => u.id === p.author_id);
          const pApps = apps.filter((a) => a.pitch_id === p.id);
          const pScores = scores.filter((s) => s.pitch_id === p.id);
          const avgScore = pScores.length ? (pScores.reduce((acc, s) => acc + s.innovation + s.feasibility + s.presentation, 0) / pScores.length).toFixed(1) : null;
          const applied = pApps.some((a) => a.user_id === me.id);
          return `
            <article class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                <span class="badge badge-purple">💡 ${ctx.escapeHtml(p.track)}</span>
                ${avgScore ? `<span class="badge badge-green">🏆 Jüri: ${avgScore}/30 (${pScores.length})</span>` : ''}
              </div>
              <h3 style="font-size:1rem;font-weight:800;margin-bottom:4px">${ctx.escapeHtml(p.title)}</h3>
              <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:8px">${ctx.escapeHtml(p.summary)}</p>
              ${(p.needed_roles || []).length ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px">${p.needed_roles.map((r) => `<span class="demo-pill">🎯 ${ctx.escapeHtml(r)}</span>`).join('')}</div>` : ''}
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--border)">
                <span style="font-size:0.75rem;color:var(--text-muted)">👤 ${ctx.escapeHtml(author ? author.name : 'Üye')} • ${pApps.length} başvuru</span>
                <div style="display:flex;gap:6px">
                  ${p.author_id !== me.id && !applied ? `<button type="button" class="btn btn-primary btn-sm" data-apply-pitch="${p.id}">✋ Başvur</button>` : applied ? `<span class="badge badge-green">✓ Başvurdun</span>` : ''}
                  ${isStaff ? `<button type="button" class="btn btn-secondary btn-sm" data-score-pitch="${p.id}">⭐ Jüri Puanı</button>` : ''}
                </div>
              </div>
            </article>`;
        }).join('') : `<div class="empty-state" style="grid-column:1/-1">Henüz proje fikri açılmadı. MECHATHON için ilk fikri sen paylaş! 💡</div>`}
      </div>`;
  }

  function renderMilestonesTab(ctx) {
    const list = (ctx.state.v3 && ctx.state.v3.milestones) || [];
    const isStaff = ctx.isClubStaff();
    const isAdmin = ctx.isSiteAdmin();
    const statusLabels = { draft: ['badge-gray', 'Taslak'], in_review: ['badge-amber', 'İncelemede'], submitted: ['badge-blue', 'Yüklendi'], approved: ['badge-green', 'Onaylandı'] };

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <div style="font-size:0.82rem;color:var(--text-secondary)">TEKNOFEST (ÖTR, KTR, ATİR), ERC, ARC, İZTECH RoboLeague & TÜBİTAK 2209 teslim takvimi</div>
        ${isStaff ? `<button type="button" class="btn btn-primary btn-sm" id="v3-btn-new-ms">+ Teslim Ekle</button>` : ''}
      </div>
      <div class="grid-2">
        ${list.length ? list.map((m) => {
          const daysLeft = Math.ceil((new Date(m.due_date + 'T23:59:59').getTime() - Date.now()) / 86400000);
          const [sc, st] = statusLabels[m.status] || statusLabels.draft;
          const safeDoc = ctx.safeExternalUrl(m.doc_url);
          return `
            <article class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                <div style="display:flex;gap:5px;flex-wrap:wrap">
                  <span class="badge badge-purple">${ctx.escapeHtml(m.competition_name)}</span>
                  <span class="badge badge-blue">${ctx.escapeHtml(m.stage)}</span>
                </div>
                <span class="badge ${sc}">${st}</span>
              </div>
              <h3 style="font-size:0.98rem;font-weight:800;margin-bottom:4px">${ctx.escapeHtml(m.title)}</h3>
              <div style="font-size:0.78rem;color:${daysLeft <= 7 ? 'var(--danger)' : 'var(--text-muted)'};font-weight:700;margin-bottom:8px">
                📅 Son Teslim: ${ctx.formatDateTR(m.due_date)} (${daysLeft >= 0 ? `${daysLeft} gün kaldı` : `${Math.abs(daysLeft)} gün geçti`})
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${safeDoc ? `<a href="${ctx.escapeHtml(safeDoc)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">📄 Doküman</a>` : ''}
                ${isStaff ? `
                  <select class="form-select" style="width:auto;padding:5px 8px;font-size:0.75rem" data-ms-status="${m.id}">
                    ${Object.entries(statusLabels).map(([k, [, lbl]]) => `<option value="${k}" ${m.status === k ? 'selected' : ''}>${lbl}</option>`).join('')}
                  </select>
                ` : ''}
                ${isAdmin ? `<button type="button" class="btn btn-danger btn-sm" data-del-ms="${m.id}">Sil</button>` : ''}
              </div>
            </article>`;
        }).join('') : `<div class="empty-state" style="grid-column:1/-1">Henüz yarışma teslim tarihi eklenmedi.</div>`}
      </div>`;
  }

  function renderPollsTab(ctx) {
    const v3 = ctx.state.v3 || {};
    const polls = v3.polls || [];
    const votes = v3.pollVotes || [];
    const me = ctx.currentUser();
    const isStaff = ctx.isClubStaff();
    const isAdmin = ctx.isSiteAdmin();

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <div style="font-size:0.82rem;color:var(--text-secondary)">Kulüp içi canlı oylama ve hızlı karar anketleri</div>
        ${isStaff ? `<button type="button" class="btn btn-primary btn-sm" id="v3-btn-new-poll">+ Yeni Anket</button>` : ''}
      </div>
      <div class="grid-2">
        ${polls.length ? polls.map((p) => {
          const opts = Array.isArray(p.options) ? p.options : [];
          const pVotes = votes.filter((v) => v.poll_id === p.id);
          const myVote = pVotes.find((v) => v.user_id === me.id);
          return `
            <article class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <span class="badge ${p.is_closed ? 'badge-gray' : 'badge-green'}">${p.is_closed ? 'Kapandı' : '● Canlı Oylama'}</span>
                <span style="font-size:0.75rem;color:var(--text-muted)">${pVotes.length} oy</span>
              </div>
              <h3 style="font-size:0.98rem;font-weight:800;margin-bottom:10px">${ctx.escapeHtml(p.question)}</h3>
              <div class="stack" style="gap:6px;margin-bottom:10px">
                ${opts.map((opt, idx) => {
                  const cnt = pVotes.filter((v) => Number(v.option_index) === idx).length;
                  const pct = pVotes.length ? Math.round((cnt / pVotes.length) * 100) : 0;
                  const chosen = myVote && Number(myVote.option_index) === idx;
                  return `
                    <button type="button" class="poll-option-btn ${chosen ? 'chosen' : ''}" data-vote-poll="${p.id}" data-vote-idx="${idx}" ${p.is_closed ? 'disabled' : ''}>
                      <div class="poll-option-fill" style="width:${pct}%"></div>
                      <span style="position:relative;z-index:1">${chosen ? '✓ ' : ''}${ctx.escapeHtml(opt)}</span>
                      <strong style="position:relative;z-index:1">%${pct} (${cnt})</strong>
                    </button>`;
                }).join('')}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${isStaff ? `<button type="button" class="btn btn-secondary btn-sm" data-toggle-poll="${p.id}">${p.is_closed ? 'Tekrar Aç' : 'Anketi Kapat'}</button>` : ''}
                ${isAdmin ? `<button type="button" class="btn btn-danger btn-sm" data-del-poll="${p.id}">Sil</button>` : ''}
              </div>
            </article>`;
        }).join('') : `<div class="empty-state" style="grid-column:1/-1">Henüz canlı anket açılmadı.</div>`}
      </div>`;
  }

  function renderAlumniTab(ctx) {
    const alumni = (ctx.state.users || []).filter((u) => u.isAlumni);
    const careers = (ctx.state.v3 && ctx.state.v3.careers) || [];
    const isAdmin = ctx.isSiteAdmin();
    const typeLabel = { internship: ['badge-blue', 'Staj İlanı'], job: ['badge-green', 'İş İlanı'], advisory: ['badge-purple', 'Danışmanlık'] };

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <div style="font-size:0.82rem;color:var(--text-secondary)">Mezunlarımızla bağımızı koruyor; staj, iş ve sektör danışmanlığı fırsatlarını paylaşıyoruz.</div>
        <button type="button" class="btn btn-primary btn-sm" id="v3-btn-new-career">+ İlan / Danışmanlık Paylaş</button>
      </div>

      ${alumni.length ? `
        <div class="card" style="margin-bottom:14px">
          <h3 class="section-title" style="margin-bottom:8px">🎓 MCBÜ PİK Mezunları (${alumni.length})</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${alumni.map((a) => `
              <button type="button" class="chip" data-view-profile="${a.id}">
                🎓 ${ctx.escapeHtml(a.name)}${a.company ? ` • ${ctx.escapeHtml(a.company)}` : ''}${a.graduationYear ? ` (${a.graduationYear})` : ''}
              </button>`).join('')}
          </div>
        </div>
      ` : ''}

      <div class="grid-2">
        ${careers.length ? careers.map((c) => {
          const [tc, tl] = typeLabel[c.post_type] || typeLabel.internship;
          const safeUrl = ctx.safeExternalUrl(c.apply_url);
          return `
            <article class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                <span class="badge ${tc}">${tl}</span>
                ${!c.approved ? `<span class="badge badge-amber">⏳ Onay Bekliyor</span>` : ''}
              </div>
              <h3 style="font-size:0.98rem;font-weight:800">${ctx.escapeHtml(c.title)}</h3>
              <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:6px">🏢 ${ctx.escapeHtml(c.company)} • 📍 ${ctx.escapeHtml(c.location)}</div>
              <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:10px">${ctx.escapeHtml(c.description)}</p>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${safeUrl ? `<a href="${ctx.escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">🔗 Başvur / İncele</a>` : ''}
                ${isAdmin && !c.approved ? `<button type="button" class="btn btn-secondary btn-sm" data-approve-career="${c.id}">✓ Yayınla</button>` : ''}
                ${isAdmin ? `<button type="button" class="btn btn-danger btn-sm" data-del-career="${c.id}">Sil</button>` : ''}
              </div>
            </article>`;
        }).join('') : `<div class="empty-state" style="grid-column:1/-1">Henüz onaylı staj veya kariyer ilanı bulunmuyor.</div>`}
      </div>`;
  }

  function bindHubEvents(ctx, content) {
    content.querySelectorAll('[data-hubsub]').forEach((el) => {
      el.addEventListener('click', () => { hubSubTab = el.getAttribute('data-hubsub'); ctx.renderCurrentView(); });
    });

    const wikiSearch = document.getElementById('v3-wiki-search');
    if (wikiSearch) {
      wikiSearch.addEventListener('input', (e) => {
        wikiQuery = e.target.value;
        const pos = e.target.selectionStart;
        ctx.renderCurrentView();
        const ni = document.getElementById('v3-wiki-search');
        if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
      });
    }

    document.getElementById('v3-btn-add-wiki')?.addEventListener('click', () => {
      ctx.openModal('📚 Yeni Teknik Kaynak Ekle', `
        <form id="v3-wiki-form">
          <div class="form-group"><label class="form-label">Başlık *</label><input name="title" class="form-input" placeholder="Örn: STM32 Kalman Filtresi Başlangıç Rehberi" required /></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Kategori</label><select name="cat" class="form-select"><option>SolidWorks / CAD</option><option>Altium / PCB</option><option>STM32 / Arduino</option><option>OpenRocket / ANSYS</option><option>KTR / ÖTR / ATİR Şablonları</option><option>Genel</option></select></div>
            <div class="form-group"><label class="form-label">Tür</label><select name="type" class="form-select"><option value="doc">Doküman</option><option value="video">Video</option><option value="template">Şablon</option><option value="link">Bağlantı</option></select></div>
          </div>
          <div class="form-group"><label class="form-label">Özet / İçerik *</label><textarea name="summary" class="form-textarea" rows="3" required></textarea></div>
          <div class="form-group"><label class="form-label">Harici Link (https://)</label><input name="url" class="form-input" type="url" placeholder="https://..." /></div>
          <button type="submit" class="btn btn-primary btn-full">Kaynağı Yayınla</button>
        </form>
      `);
      document.getElementById('v3-wiki-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rawUrl = fd.get('url').toString().trim();
        const safeUrl = rawUrl ? ctx.safeExternalUrl(rawUrl) : '';
        if (rawUrl && !safeUrl) return ctx.showToast('Link geçerli bir https:// adresi olmalıdır.');
        const { error } = await ctx.sb.from('knowledge_resources').insert({
          title: fd.get('title').toString().trim(),
          category: fd.get('cat').toString(),
          resource_type: fd.get('type').toString(),
          summary: fd.get('summary').toString().trim(),
          external_url: safeUrl,
          created_by: ctx.currentUser().id
        });
        if (error) return ctx.showToast('Eklenemedi: ' + error.message);
        await ctx.syncFromCloud();
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast('Teknik kaynak eklendi! 📚');
      });
    });

    content.querySelectorAll('[data-pin-wiki]').forEach((btn) => btn.addEventListener('click', async () => {
      const w = ((ctx.state.v3 && ctx.state.v3.wiki) || []).find((x) => x.id === btn.getAttribute('data-pin-wiki'));
      if (!w) return;
      await ctx.sb.from('knowledge_resources').update({ is_pinned: !w.is_pinned }).eq('id', w.id);
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
    }));

    content.querySelectorAll('[data-del-wiki]').forEach((btn) => btn.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('Bu kaynağı silmek istediğinize emin misiniz?')) return;
      await ctx.sb.from('knowledge_resources').delete().eq('id', btn.getAttribute('data-del-wiki'));
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
    }));

    document.getElementById('v4-btn-upload-wiki-pdf')?.addEventListener('click', () => {
      if (global.PikModulesV4) global.PikModulesV4.openWikiPdfUploadModal(ctx);
    });
    content.querySelectorAll('[data-wiki-fmode]').forEach((btn) => btn.addEventListener('click', () => {
      wikiFilterMode = btn.getAttribute('data-wiki-fmode') || 'all';
      ctx.renderCurrentView();
    }));
    content.querySelectorAll('[data-v4-wiki-fav]').forEach((btn) => btn.addEventListener('click', () => {
      if (global.PikModulesV4) global.PikModulesV4.toggleWikiProgress(ctx, btn.getAttribute('data-v4-wiki-fav'), 'favorite');
    }));
    content.querySelectorAll('[data-v4-wiki-done]').forEach((btn) => btn.addEventListener('click', () => {
      if (global.PikModulesV4) global.PikModulesV4.toggleWikiProgress(ctx, btn.getAttribute('data-v4-wiki-done'), 'completed');
    }));

    // Fikir Pazarı & MECHATHON
    document.getElementById('v3-btn-new-pitch')?.addEventListener('click', () => {
      ctx.openModal('💡 Yeni Proje Fikri / MECHATHON Ekibi', `
        <form id="v3-pitch-form">
          <div class="form-group"><label class="form-label">Proje Başlığı *</label><input name="title" class="form-input" required /></div>
          <div class="form-group"><label class="form-label">Kategori</label><select name="track" class="form-select"><option>MECHATHON</option><option>TEKNOFEST</option><option>TÜBİTAK 2209</option><option>ÜNİDES</option><option>Girişim</option></select></div>
          <div class="form-group"><label class="form-label">Aranan Roller (Virgülle ayır)</label><input name="roles" class="form-input" placeholder="Gömülü Yazılımcı, Mekanik Tasarım, Sunum" /></div>
          <div class="form-group"><label class="form-label">Proje Özeti *</label><textarea name="summary" class="form-textarea" rows="3" required></textarea></div>
          <button type="submit" class="btn btn-primary btn-full">Fikri Yayınla</button>
        </form>
      `);
      document.getElementById('v3-pitch-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const roles = fd.get('roles').toString().split(',').map((s) => s.trim()).filter(Boolean);
        const { error } = await ctx.sb.from('project_pitches').insert({
          author_id: ctx.currentUser().id,
          title: fd.get('title').toString().trim(),
          track: fd.get('track').toString(),
          needed_roles: roles,
          summary: fd.get('summary').toString().trim()
        });
        if (error) return ctx.showToast('Eklenemedi: ' + error.message);
        await ctx.syncFromCloud();
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast('Proje fikriniz yayınlandı! 💡');
      });
    });

    content.querySelectorAll('[data-apply-pitch]').forEach((btn) => btn.addEventListener('click', async () => {
      const role = await window.PikDialog.prompt('Hangi rol için başvuruyorsunuz? (Örn: Yazılım / Mekanik)') || 'Ekip Üyesi';
      const { error } = await ctx.sb.from('project_pitch_applicants').insert({
        pitch_id: btn.getAttribute('data-apply-pitch'),
        user_id: ctx.currentUser().id,
        role_applied: role
      });
      if (error) return ctx.showToast('Başvuru yapılamadı: ' + error.message);
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
      ctx.showToast('Fikre başvurunuz iletildi! ✋');
    }));

    content.querySelectorAll('[data-score-pitch]').forEach((btn) => btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-score-pitch');
      ctx.openModal('⭐ MECHATHON Jüri Değerlendirmesi', `
        <form id="v3-score-form">
          <div class="form-row">
            <div class="form-group"><label class="form-label">İnovasyon (1-10)</label><input name="inno" type="number" min="1" max="10" value="8" class="form-input" required /></div>
            <div class="form-group"><label class="form-label">Uygulanabilirlik (1-10)</label><input name="feas" type="number" min="1" max="10" value="8" class="form-input" required /></div>
            <div class="form-group"><label class="form-label">Sunum (1-10)</label><input name="pres" type="number" min="1" max="10" value="8" class="form-input" required /></div>
          </div>
          <div class="form-group"><label class="form-label">Jüri Notu</label><textarea name="comment" class="form-textarea" rows="2"></textarea></div>
          <button type="submit" class="btn btn-primary btn-full">Puanı Kaydet</button>
        </form>
      `);
      document.getElementById('v3-score-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const { error } = await ctx.sb.from('mechathon_scores').upsert({
          pitch_id: pid,
          judge_id: ctx.currentUser().id,
          innovation: Number(fd.get('inno')),
          feasibility: Number(fd.get('feas')),
          presentation: Number(fd.get('pres')),
          comment: fd.get('comment').toString().trim()
        }, { onConflict: 'pitch_id,judge_id' });
        if (error) return ctx.showToast('Puan kaydedilemedi: ' + error.message);
        await ctx.syncFromCloud();
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast('Jüri puanınız kaydedildi! 🏆');
      });
    }));

    document.getElementById('v3-btn-scores-csv')?.addEventListener('click', () => {
      const v3 = ctx.state.v3 || {};
      const headers = ['Proje', 'Juri', 'Inovasyon', 'Uygulanabilirlik', 'Sunum', 'Toplam', 'Yorum'];
      const rows = (v3.mechathonScores || []).map((s) => {
        const p = (v3.pitches || []).find((x) => x.id === s.pitch_id);
        const j = ctx.state.users.find((x) => x.id === s.judge_id);
        return [p ? p.title : '', j ? j.name : '', s.innovation, s.feasibility, s.presentation, s.innovation + s.feasibility + s.presentation, s.comment];
      });
      const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
      ctx.downloadFile('mechathon-juri-skorlari.csv', csv, 'text/csv;charset=utf-8;');
    });

    // Milestone
    document.getElementById('v3-btn-new-ms')?.addEventListener('click', () => {
      ctx.openModal('🏁 Yeni Yarışma Teslimi (Milestone)', `
        <form id="v3-ms-form">
          <div class="form-row">
            <div class="form-group"><label class="form-label">Takım</label><select name="team" class="form-select"><option value="a2-stardust">A2 Stardust</option><option value="vorion-robotics">Vorion Robotics</option><option value="uartek-rover">UARTEK Rover Team</option></select></div>
            <div class="form-group"><label class="form-label">Yarışma *</label><input name="comp" class="form-input" value="TEKNOFEST" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Aşama *</label><input name="stage" class="form-input" placeholder="ÖTR / KTR / ATİR" required /></div>
            <div class="form-group"><label class="form-label">Son Tarih *</label><input name="due" type="date" class="form-input" required /></div>
          </div>
          <div class="form-group"><label class="form-label">Başlık *</label><input name="title" class="form-input" placeholder="Örn: Ön Tasarım Raporu Teslimi" required /></div>
          <div class="form-group"><label class="form-label">Doküman Linki (https://)</label><input name="doc" type="url" class="form-input" /></div>
          <button type="submit" class="btn btn-primary btn-full">Kaydet</button>
        </form>
      `);
      document.getElementById('v3-ms-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rawDoc = fd.get('doc').toString().trim();
        const safeDoc = rawDoc ? ctx.safeExternalUrl(rawDoc) : '';
        const { error } = await ctx.sb.from('competition_milestones').insert({
          team_slug: fd.get('team').toString(),
          competition_name: fd.get('comp').toString().trim(),
          stage: fd.get('stage').toString().trim(),
          due_date: fd.get('due').toString(),
          title: fd.get('title').toString().trim(),
          doc_url: safeDoc,
          created_by: ctx.currentUser().id
        });
        if (error) return ctx.showToast('Eklenemedi: ' + error.message);
        await ctx.syncFromCloud();
        ctx.closeModal();
        ctx.renderCurrentView();
      });
    });

    content.querySelectorAll('[data-ms-status]').forEach((sel) => sel.addEventListener('change', async () => {
      await ctx.sb.from('competition_milestones').update({ status: sel.value }).eq('id', sel.getAttribute('data-ms-status'));
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
      ctx.showToast('Milestone durumu güncellendi.');
    }));

    content.querySelectorAll('[data-del-ms]').forEach((btn) => btn.addEventListener('click', async () => {
      await ctx.sb.from('competition_milestones').delete().eq('id', btn.getAttribute('data-del-ms'));
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
    }));

    // Canlı Anketler
    document.getElementById('v3-btn-new-poll')?.addEventListener('click', () => {
      ctx.openModal('📊 Yeni Canlı Kulüp Anketi', `
        <form id="v3-poll-form">
          <div class="form-group"><label class="form-label">Anket Sorusu *</label><input name="q" class="form-input" placeholder="Örn: Haftaya hangi teknik atölyeyi yapalım?" required /></div>
          <div class="form-group"><label class="form-label">Seçenekler (Her satıra bir seçenek) *</label><textarea name="opts" class="form-textarea" rows="4" placeholder="SolidWorks Montaj&#10;Altium PCB Tasarım&#10;STM32 Gömülü C" required></textarea></div>
          <button type="submit" class="btn btn-primary btn-full">Anketi Başlat</button>
        </form>
      `);
      document.getElementById('v3-poll-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const options = fd.get('opts').toString().split('\n').map((s) => s.trim()).filter(Boolean);
        if (options.length < 2) return ctx.showToast('En az 2 seçenek girin.');
        const { error } = await ctx.sb.from('polls').insert({
          question: fd.get('q').toString().trim(),
          options,
          created_by: ctx.currentUser().id
        });
        if (error) return ctx.showToast('Açılamadı: ' + error.message);
        await ctx.syncFromCloud();
        ctx.closeModal();
        ctx.renderCurrentView();
      });
    });

    content.querySelectorAll('[data-vote-poll]').forEach((btn) => btn.addEventListener('click', async () => {
      const pollId = btn.getAttribute('data-vote-poll');
      const idx = Number(btn.getAttribute('data-vote-idx'));
      const { error } = await ctx.sb.from('poll_votes').upsert({ poll_id: pollId, user_id: ctx.currentUser().id, option_index: idx }, { onConflict: 'poll_id,user_id' });
      if (error) return ctx.showToast('Oy kaydedilemedi: ' + error.message);
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
      ctx.showToast('Oyunuz kaydedildi! ✓');
    }));

    content.querySelectorAll('[data-toggle-poll]').forEach((btn) => btn.addEventListener('click', async () => {
      const p = ((ctx.state.v3 && ctx.state.v3.polls) || []).find((x) => x.id === btn.getAttribute('data-toggle-poll'));
      if (!p) return;
      await ctx.sb.from('polls').update({ is_closed: !p.is_closed }).eq('id', p.id);
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
    }));

    content.querySelectorAll('[data-del-poll]').forEach((btn) => btn.addEventListener('click', async () => {
      await ctx.sb.from('polls').delete().eq('id', btn.getAttribute('data-del-poll'));
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
    }));

    // Alumni & Kariyer
    document.getElementById('v3-btn-new-career')?.addEventListener('click', () => {
      ctx.openModal('🎓 Staj / İş / Danışmanlık İlanı Paylaş', `
        <form id="v3-career-form">
          <div class="form-row">
            <div class="form-group"><label class="form-label">İlan Türü</label><select name="type" class="form-select"><option value="internship">Staj İlanı</option><option value="job">İş İlanı</option><option value="advisory">Sektör Danışmanlığı</option></select></div>
            <div class="form-group"><label class="form-label">Şirket / Kurum *</label><input name="company" class="form-input" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Pozisyon / Başlık *</label><input name="title" class="form-input" required /></div>
            <div class="form-group"><label class="form-label">Konum</label><input name="loc" class="form-input" value="Manisa / İzmir / Uzaktan" /></div>
          </div>
          <div class="form-group"><label class="form-label">Başvuru Linki (https://)</label><input name="url" type="url" class="form-input" /></div>
          <div class="form-group"><label class="form-label">Açıklama *</label><textarea name="desc" class="form-textarea" rows="3" required></textarea></div>
          <button type="submit" class="btn btn-primary btn-full">Paylaş (Yönetim Onayına Gönder)</button>
        </form>
      `);
      document.getElementById('v3-career-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rawUrl = fd.get('url').toString().trim();
        const safeUrl = rawUrl ? ctx.safeExternalUrl(rawUrl) : '';
        const { error } = await ctx.sb.from('career_posts').insert({
          author_id: ctx.currentUser().id,
          post_type: fd.get('type').toString(),
          company: fd.get('company').toString().trim(),
          title: fd.get('title').toString().trim(),
          location: fd.get('loc').toString().trim(),
          apply_url: safeUrl,
          description: fd.get('desc').toString().trim(),
          approved: ctx.isSiteAdmin()
        });
        if (error) return ctx.showToast('Paylaşılamadı: ' + error.message);
        await ctx.syncFromCloud();
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast(ctx.isSiteAdmin() ? 'İlan yayınlandı!' : 'İlanınız Üst Yönetim onayına iletildi!');
      });
    });

    content.querySelectorAll('[data-approve-career]').forEach((btn) => btn.addEventListener('click', async () => {
      await ctx.sb.from('career_posts').update({ approved: true }).eq('id', btn.getAttribute('data-approve-career'));
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
      ctx.showToast('Kariyer ilanı yayınlandı ✓');
    }));

    content.querySelectorAll('[data-del-career]').forEach((btn) => btn.addEventListener('click', async () => {
      await ctx.sb.from('career_posts').delete().eq('id', btn.getAttribute('data-del-career'));
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
    }));
  }

  // ========================================================================
  // 4. SADECE ÜST YÖNETİM MODÜLLERİ (ADMIN / BAŞKAN / BAŞKAN YARDIMCISI)
  // ========================================================================
  function openSksPdfReportModal(ctx) {
    if (!ctx.isSiteAdmin()) return ctx.showToast('Bu rapor yalnızca Üst Yönetim tarafından oluşturulabilir.');
    const yearStart = `${new Date().getFullYear() - 1}-09-01`;
    const yearEnd = new Date().toISOString().slice(0, 10);
    ctx.openModal('🏛️ Tek Tıkla Rektörlük / SKS Faaliyet Raporu (PDF)', `
      <form id="v3-sks-form">
        <div class="form-row">
          <div class="form-group"><label class="form-label">Başlangıç Tarihi</label><input name="from" type="date" class="form-input" value="${yearStart}" required /></div>
          <div class="form-group"><label class="form-label">Bitiş Tarihi</label><input name="to" type="date" class="form-input" value="${yearEnd}" required /></div>
        </div>
        <div class="form-group"><label class="form-label">Rapor Başlığı</label><input name="title" class="form-input" value="MCBÜ PİK — Akademik Yıl Faaliyet Raporu" required /></div>
        <button type="submit" class="btn btn-primary btn-full">🖨️ Resmi PDF Raporunu Oluştur</button>
      </form>
    `);
    document.getElementById('v3-sks-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const from = fd.get('from').toString();
      const to = fd.get('to').toString();
      const title = fd.get('title').toString().trim();
      const evs = (ctx.state.events || []).filter((ev) => (!ev.date || (ev.date >= from && ev.date <= to)));
      const uniqueParticipants = new Set();
      let totalAttend = 0;
      evs.forEach((ev) => {
        (ev.attendees || []).forEach((id) => { uniqueParticipants.add(id); totalAttend++; });
      });
      const deptCounts = {};
      (ctx.state.users || []).forEach((u) => { deptCounts[u.department || 'Diğer'] = (deptCounts[u.department || 'Diğer'] || 0) + 1; });
      const feedbacks = (ctx.state.v3 && ctx.state.v3.eventFeedback) || [];
      const avgRating = feedbacks.length ? (feedbacks.reduce((a, f) => a + Number(f.rating || 0), 0) / feedbacks.length).toFixed(2) : '-';
      const milestones = (ctx.state.v3 && ctx.state.v3.milestones) || [];

      const win = window.open('', '_blank');
      if (!win) return ctx.showToast('Yazdırma penceresi tarayıcı tarafından engellendi.');
      win.document.write(`
        <!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>${ctx.escapeHtml(title)}</title>
        <style>body{font-family:Arial,sans-serif;padding:28px;color:#0f172a;line-height:1.5}h1{margin:0 0 4px;font-size:20px}h2{margin:20px 0 8px;font-size:15px;border-bottom:2px solid #1a47c2;padding-bottom:4px;color:#1a47c2}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}th{background:#f1f5f9}.kpi{display:flex;gap:12px;margin:14px 0}.kpi div{flex:1;border:1px solid #cbd5e1;border-radius:8px;padding:10px;text-align:center}.kpi strong{display:block;font-size:18px;color:#1a47c2}</style></head>
        <body>
          <h1>${ctx.escapeHtml(title)}</h1>
          <div style="font-size:12px;color:#475569">Manisa Celal Bayar Üniversitesi Proje ve İnovasyon Kulübü (MCBÜ PİK) • Dönem: ${ctx.escapeHtml(from)} – ${ctx.escapeHtml(to)}</div>
          <div class="kpi">
            <div><strong>${(ctx.state.users || []).length}</strong>Toplam Kayıtlı Üye</div>
            <div><strong>${evs.length}</strong>Düzenlenen Etkinlik</div>
            <div><strong>${totalAttend} (${uniqueParticipants.size} tekil)</strong>Toplam Katılım</div>
            <div><strong>⭐ ${avgRating} / 5</strong>Memnuniyet Ort.</div>
          </div>
          <h2>1. Etkinlikler ve Katılım Dökümü</h2>
          <table><thead><tr><th>Tarih</th><th>Etkinlik</th><th>Kategori</th><th>Konum</th><th>Katılımcı</th></tr></thead>
          <tbody>${evs.map((ev) => `<tr><td>${ctx.escapeHtml(ev.date)}</td><td>${ctx.escapeHtml(ev.title)}</td><td>${ctx.escapeHtml(ev.category)}</td><td>${ctx.escapeHtml(ev.location)}</td><td>${(ev.attendees || []).length}</td></tr>`).join('') || '<tr><td colspan="5">Kayıt yok</td></tr>'}</tbody></table>
          <h2>2. Fakülte / Bölüm Dağılımı</h2>
          <table><thead><tr><th>Bölüm</th><th>Üye Sayısı</th></tr></thead>
          <tbody>${Object.entries(deptCounts).sort((a, b) => b[1] - a[1]).map(([d, c]) => `<tr><td>${ctx.escapeHtml(d)}</td><td>${c}</td></tr>`).join('')}</tbody></table>
          <h2>3. Teknoloji Takımları & Yarışma Kilometre Taşları (${milestones.length})</h2>
          <table><thead><tr><th>Takım</th><th>Yarışma</th><th>Aşama / Başlık</th><th>Tarih</th><th>Durum</th></tr></thead>
          <tbody>${milestones.map((m) => `<tr><td>${ctx.escapeHtml(m.team_slug)}</td><td>${ctx.escapeHtml(m.competition_name)}</td><td>${ctx.escapeHtml(m.stage)} — ${ctx.escapeHtml(m.title)}</td><td>${ctx.escapeHtml(m.due_date)}</td><td>${ctx.escapeHtml(m.status)}</td></tr>`).join('') || '<tr><td colspan="5">Vorion Robotics, A2 Stardust ve UARTEK Rover Team aktif olarak yarışmalara hazırlanmaktadır.</td></tr>'}</tbody></table>
          <p style="margin-top:28px;font-size:11px;color:#64748b">Bu rapor MCBÜ PİK Yönetim Portalı v3.0 tarafından ${new Date().toLocaleString('tr-TR')} tarihinde otomatik üretilmiştir.</p>
          <script>window.onload=function(){window.print();}</script>
        </body></html>
      `);
      win.document.close();
    });
  }

  async function openMfaSetupModal(ctx) {
    if (!ctx.isSiteAdmin()) return ctx.showToast('2FA yönetimi Üst Yönetim içindir.');
    try {
      const { data: factors } = await ctx.sb.auth.mfa.listFactors();
      const verified = (factors && factors.totp || []).filter((f) => f.status === 'verified');
      if (verified.length) {
        ctx.openModal('🔐 İki Aşamalı Doğrulama (2FA / TOTP)', `
          <div class="alert-box alert-success" style="margin-bottom:12px">✓ Hesabınızda TOTP (Authenticator) 2FA aktif!</div>
          <button type="button" id="v3-mfa-unenroll" class="btn btn-danger btn-full btn-sm">2FA'yı Devre Dışı Bırak</button>
        `);
        document.getElementById('v3-mfa-unenroll')?.addEventListener('click', async () => {
          await ctx.sb.auth.mfa.unenroll({ factorId: verified[0].id });
          ctx.closeModal();
          ctx.showToast('2FA devre dışı bırakıldı.');
        });
        return;
      }
      const { data, error } = await ctx.sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'MCBU PIK Leadership' });
      if (error) return ctx.showToast('2FA başlatılamadı (Supabase projesinde MFA etkin olmalıdır): ' + error.message);
      ctx.openModal('🔐 2FA (Authenticator) Kurulumu', `
        <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:10px">Google Authenticator veya Authy uygulamasıyla QR kodu tarayın ve üretilen 6 haneli kodu girin:</p>
        <div style="text-align:center;margin-bottom:12px"><img src="${data.totp.qr_code}" alt="2FA QR" style="width:180px;height:180px;border-radius:12px;background:#fff;padding:8px" /></div>
        <form id="v3-mfa-verify-form">
          <div class="form-group"><label class="form-label">6 Haneli Doğrulama Kodu *</label><input id="v3-mfa-code" class="form-input otp-input" maxlength="6" inputmode="numeric" required /></div>
          <button type="submit" class="btn btn-primary btn-full">✓ 2FA'yı Etkinleştir</button>
        </form>
      `);
      document.getElementById('v3-mfa-verify-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = document.getElementById('v3-mfa-code').value.trim();
        const { data: chal, error: cErr } = await ctx.sb.auth.mfa.challenge({ factorId: data.id });
        if (cErr) return ctx.showToast(cErr.message);
        const { error: vErr } = await ctx.sb.auth.mfa.verify({ factorId: data.id, challengeId: chal.id, code });
        if (vErr) return ctx.showToast('Kod hatalı: ' + vErr.message);
        ctx.closeModal();
        ctx.showToast('2FA başarıyla etkinleştirildi! 🔐');
      });
    } catch (err) {
      ctx.showToast('2FA hatası: ' + (err.message || 'Desteklenmiyor'));
    }
  }

  function renderLeadershipSuite(ctx) {
    if (!ctx.isSiteAdmin()) return '';
    const v3 = ctx.state.v3 || {};
    const mentorships = v3.mentorships || [];
    const handovers = v3.handovers || [];
    const delReqs = (v3.deletionRequests || []).filter((r) => r.status === 'pending');
    const secAlerts = (v3.securityAlerts || []).filter((a) => !a.resolved);
    const depts = Array.from(new Set((ctx.state.users || []).map((u) => u.department).filter(Boolean)));
    const q = talentQuery.trim().toLowerCase();
    const matchedTalent = (ctx.state.users || []).filter((u) => {
      const evCnt = (ctx.state.events || []).filter((e) => (e.attendees || []).includes(u.id)).length;
      const qOk = !q || (u.skills || '').toLowerCase().includes(q) || u.name.toLowerCase().includes(q) || (u.department || '').toLowerCase().includes(q);
      const dOk = talentDept === 'all' || u.department === talentDept;
      return qOk && dOk && evCnt >= talentMinEvents;
    });

    return `
      <div class="card" style="margin-top:14px">
        <div class="section-header" style="margin-bottom:10px">
          <div>
            <h3 class="section-title">🏛️ Üst Yönetim Özel Araçları (v3.0)</h3>
            <p style="font-size:0.76rem;color:var(--text-muted)">Yalnızca Admin, Başkan ve Başkan Yardımcısı erişebilir</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary btn-sm" id="v3-btn-sks-pdf">🏛️ SKS Faaliyet Raporu (PDF)</button>
            <button type="button" class="btn btn-secondary btn-sm" id="v3-btn-handover-new">📦 Devir-Teslim Paketi</button>
            <button type="button" class="btn btn-outline btn-sm" id="v3-btn-mfa">🔐 2FA (TOTP)</button>
            <button type="button" class="btn btn-danger btn-sm" id="v3-btn-purge-retention">🗑️ KVKK Süresi Dolanları İmha Et</button>
          </div>
        </div>

        ${secAlerts.length ? `
          <div style="margin-bottom:12px">
            <strong style="font-size:0.82rem;color:var(--danger);display:block;margin-bottom:6px">🚨 Güvenlik & Atölye İSG Uyarıları (${secAlerts.length})</strong>
            ${secAlerts.slice(0, 6).map((a) => `
              <div class="audit-item">
                <div><span class="badge badge-red">${ctx.escapeHtml(a.severity)}</span> <span>${ctx.escapeHtml(a.message)}</span></div>
                <button type="button" class="btn btn-secondary btn-sm" data-resolve-alert="${a.id}">Çözüldü</button>
              </div>`).join('')}
          </div>
        ` : ''}

        ${delReqs.length ? `
          <div style="margin-bottom:12px">
            <strong style="font-size:0.82rem;display:block;margin-bottom:6px">🔒 KVKK Hesap Silme / Anonimleştirme Talepleri (${delReqs.length})</strong>
            ${delReqs.map((r) => {
              const u = ctx.state.users.find((x) => x.id === r.user_id);
              return `
                <div class="audit-item">
                  <div><strong>${ctx.escapeHtml(u ? u.name : 'Üye')}</strong> — ${ctx.escapeHtml(r.reason || 'Talep')}</div>
                  <div style="display:flex;gap:5px">
                    <button type="button" class="btn btn-danger btn-sm" data-approve-delreq="${r.id}" data-delreq-uid="${r.user_id}">Anonimleştir</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-reject-delreq="${r.id}">Reddet</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        ` : ''}

        <div class="grid-2" style="margin-top:10px">
          <div class="card" style="background:var(--bg-subtle)">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong style="font-size:0.88rem">🎯 Yetenek Arama & Mentorluk (${mentorships.length})</strong>
              <button type="button" class="btn btn-primary btn-sm" id="v3-btn-new-mentor">+ Eşleştir</button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
              <input id="v3-talent-q" class="form-input" style="flex:1;min-width:130px" placeholder="Yetenek (Python, SolidWorks...)" value="${ctx.escapeHtml(talentQuery)}" />
              <select id="v3-talent-dept" class="form-select" style="width:auto">
                <option value="all">Tüm Bölümler</option>
                ${depts.map((d) => `<option value="${ctx.escapeHtml(d)}" ${talentDept === d ? 'selected' : ''}>${ctx.escapeHtml(d)}</option>`).join('')}
              </select>
            </div>
            <div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:6px">Eşleşen: <strong>${matchedTalent.length}</strong> üye</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px">
              ${matchedTalent.slice(0, 10).map((u) => `<button type="button" class="chip" data-view-profile="${u.id}">👤 ${ctx.escapeHtml(u.name)}</button>`).join('')}
            </div>
            ${mentorships.slice(0, 5).map((mp) => {
              const m1 = ctx.state.users.find((x) => x.id === mp.mentor_id);
              const m2 = ctx.state.users.find((x) => x.id === mp.mentee_id);
              return `<div class="audit-item"><div><strong>${ctx.escapeHtml(m1 ? m1.name : 'Mentor')}</strong> → ${ctx.escapeHtml(m2 ? m2.name : 'Menti')} (${ctx.escapeHtml(mp.focus_area)})</div><span class="badge badge-green">${ctx.escapeHtml(mp.status)}</span></div>`;
            }).join('')}
          </div>

          <div class="card" style="background:var(--bg-subtle)">
            <strong style="font-size:0.88rem;display:block;margin-bottom:8px">📦 Dönem Devir-Teslim Paketleri (${handovers.length})</strong>
            ${handovers.length ? handovers.slice(0, 5).map((h) => `
              <div class="audit-item">
                <div><strong>${ctx.escapeHtml(h.term_name)}</strong><div style="font-size:0.74rem;color:var(--text-muted)">${ctx.escapeHtml((h.summary || '').slice(0, 80))}</div></div>
                <button type="button" class="btn btn-secondary btn-sm" data-print-handover="${h.id}">🖨️ PDF</button>
              </div>`).join('') : `<div style="font-size:0.78rem;color:var(--text-muted)">Henüz devir-teslim paketi oluşturulmadı.</div>`}
          </div>
        </div>
      </div>
      ${global.PikModulesV4 ? global.PikModulesV4.renderSponsorCrmCard(ctx) : ''}`;
  }

  function bindLeadershipSuite(ctx, content) {
    if (!ctx.isSiteAdmin()) return;

    document.getElementById('v3-btn-sks-pdf')?.addEventListener('click', () => openSksPdfReportModal(ctx));
    document.getElementById('v3-btn-mfa')?.addEventListener('click', () => openMfaSetupModal(ctx));

    document.getElementById('v3-btn-purge-retention')?.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('KVKK saklama süresi dolmuş atölye fotoğrafları ve eski gezi tutanakları kalıcı olarak temizlenecektir. Onaylıyor musunuz?')) return;
      const { data, error } = await ctx.sb.rpc('purge_expired_retention_data');
      if (error) return ctx.showToast('İmha çalıştırılamadı: ' + error.message);
      ctx.showToast(`KVKK imha tamamlandı (Atölye foto: ${data?.workshop_photos_cleared || 0}, İmza: ${data?.expired_waivers_deleted || 0})`);
    });

    const tq = document.getElementById('v3-talent-q');
    tq?.addEventListener('input', (e) => {
      talentQuery = e.target.value;
      const pos = e.target.selectionStart;
      ctx.renderCurrentView();
      const ni = document.getElementById('v3-talent-q');
      if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
    });
    document.getElementById('v3-talent-dept')?.addEventListener('change', (e) => {
      talentDept = e.target.value;
      ctx.renderCurrentView();
    });

    document.getElementById('v3-btn-new-mentor')?.addEventListener('click', () => {
      const opts = (ctx.state.users || []).map((u) => `<option value="${u.id}">${ctx.escapeHtml(u.name)}</option>`).join('');
      ctx.openModal('🎯 Yeni Mentor–Menti Eşleştirmesi', `
        <form id="v3-mentor-form">
          <div class="form-row">
            <div class="form-group"><label class="form-label">Mentor *</label><select name="mentor" class="form-select">${opts}</select></div>
            <div class="form-group"><label class="form-label">Menti *</label><select name="mentee" class="form-select">${opts}</select></div>
          </div>
          <div class="form-group"><label class="form-label">Odak Alanı *</label><input name="focus" class="form-input" placeholder="Örn: Gömülü Yazılım / SolidWorks" required /></div>
          <button type="submit" class="btn btn-primary btn-full">Eşleştirmeyi Kaydet</button>
        </form>
      `);
      document.getElementById('v3-mentor-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const { error } = await ctx.sb.from('mentorship_pairs').insert({
          mentor_id: fd.get('mentor').toString(),
          mentee_id: fd.get('mentee').toString(),
          focus_area: fd.get('focus').toString().trim(),
          created_by: ctx.currentUser().id
        });
        if (error) return ctx.showToast('Kaydedilemedi: ' + error.message);
        await ctx.syncFromCloud();
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast('Mentorluk eşleştirmesi kaydedildi! 🎯');
      });
    });

    document.getElementById('v3-btn-handover-new')?.addEventListener('click', () => {
      ctx.openModal('📦 Dönem Devir-Teslim Paketi Oluştur', `
        <form id="v3-handover-form">
          <div class="form-group"><label class="form-label">Dönem Adı *</label><input name="term" class="form-input" value="2025-2026 Yönetim Dönemi" required /></div>
          <div class="form-group"><label class="form-label">Dönem Özeti *</label><textarea name="summary" class="form-textarea" rows="3" required></textarea></div>
          <div class="form-group"><label class="form-label">Yeni Yönetime Notlar & Aktif Sponsorlar</label><textarea name="notes" class="form-textarea" rows="3" placeholder="Şifre paylaşmadan görev devri, resmi evrak linkleri ve sponsorluk notları..."></textarea></div>
          <button type="submit" class="btn btn-primary btn-full">Devir-Teslim Paketini Kaydet</button>
        </form>
      `);
      document.getElementById('v3-handover-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const { error } = await ctx.sb.from('handover_packages').insert({
          term_name: fd.get('term').toString().trim(),
          summary: fd.get('summary').toString().trim(),
          notes_for_next_term: fd.get('notes').toString().trim(),
          status: 'completed',
          created_by: ctx.currentUser().id
        });
        if (error) return ctx.showToast('Kaydedilemedi: ' + error.message);
        await ctx.syncFromCloud();
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast('Devir-teslim paketi oluşturuldu! 📦');
      });
    });

    content.querySelectorAll('[data-print-handover]').forEach((btn) => btn.addEventListener('click', () => {
      const h = ((ctx.state.v3 && ctx.state.v3.handovers) || []).find((x) => x.id === btn.getAttribute('data-print-handover'));
      if (!h) return;
      const win = window.open('', '_blank');
      if (!win) return;
      win.document.write(`<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>${ctx.escapeHtml(h.term_name)}</title><style>body{font-family:Arial,sans-serif;padding:28px;line-height:1.6}</style></head><body><h1>MCBÜ PİK — Dönem Devir-Teslim Paketi</h1><h3>${ctx.escapeHtml(h.term_name)}</h3><h4>Özet</h4><p>${ctx.escapeHtml(h.summary)}</p><h4>Yeni Yönetime Notlar</h4><p>${ctx.escapeHtml(h.notes_for_next_term)}</p><script>window.onload=function(){window.print();}</script></body></html>`);
      win.document.close();
    }));

    content.querySelectorAll('[data-resolve-alert]').forEach((btn) => btn.addEventListener('click', async () => {
      await ctx.sb.from('security_alerts').update({ resolved: true }).eq('id', btn.getAttribute('data-resolve-alert'));
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
    }));

    content.querySelectorAll('[data-approve-delreq]').forEach((btn) => btn.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('Üye profili KVKK kapsamında anonimleştirilecek. Onaylıyor musunuz?')) return;
      const rid = btn.getAttribute('data-approve-delreq');
      const uid = btn.getAttribute('data-delreq-uid');
      await ctx.sb.from('profiles').update({ name: 'Anonim Üye', phone: '', bio: '', instagram_handle: '', linkedin_url: '', github_url: '', status: 'pending' }).eq('id', uid);
      await ctx.sb.from('account_deletion_requests').update({ status: 'approved', reviewed_by: ctx.currentUser().id }).eq('id', rid);
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
      ctx.showToast('Üye verileri KVKK kapsamında anonimleştirildi.');
    }));

    content.querySelectorAll('[data-reject-delreq]').forEach((btn) => btn.addEventListener('click', async () => {
      await ctx.sb.from('account_deletion_requests').update({ status: 'rejected', reviewed_by: ctx.currentUser().id }).eq('id', btn.getAttribute('data-reject-delreq'));
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
    }));

    if (global.PikModulesV4) global.PikModulesV4.bindSponsorCrmEvents(ctx, content);
  }

  // ========================================================================
  // 5. PROFİL EKLENTİLERİ: BİLDİRİM TERCİHLERİ & KVKK SELF-SERVİS MERKEZİ
  // ========================================================================
  function renderProfileV3Cards(ctx) {
    const u = ctx.currentUser();
    const prefs = (u && u.notificationPrefs) || { events: true, announcements: true, chat: true, teams: true, workshop: true, polls: true, quiet_start: '23:00', quiet_end: '08:00' };
    return `
      ${global.PikModulesV4 ? global.PikModulesV4.renderLearningProgressCard(ctx) : ''}
      ${global.PikModulesV4 ? global.PikModulesV4.renderWebPushCard(ctx) : ''}
      <div class="card">
        <h3 style="font-size:0.95rem;font-weight:800;margin-bottom:8px">🔔 Bildirim Tercihleri & Sessiz Saatler</h3>
        <form id="v3-notif-prefs-form">
          <div class="perm-grid" style="margin-bottom:10px">
            ${[['events', 'Etkinlikler'], ['announcements', 'Duyurular'], ['chat', 'Mesajlar'], ['teams', 'Takımlar'], ['workshop', 'Atölye'], ['polls', 'Anketler']]
              .map(([k, lbl]) => `<label class="perm-item"><input type="checkbox" name="np_${k}" ${prefs[k] !== false ? 'checked' : ''} /><span>${lbl}</span></label>`).join('')}
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Sessiz Saat Başlangıç</label><input name="qs" type="time" class="form-input" value="${ctx.escapeHtml(prefs.quiet_start || '23:00')}" /></div>
            <div class="form-group"><label class="form-label">Sessiz Saat Bitiş</label><input name="qe" type="time" class="form-input" value="${ctx.escapeHtml(prefs.quiet_end || '08:00')}" /></div>
          </div>
          <button type="submit" class="btn btn-secondary btn-full btn-sm">Tercihleri Kaydet</button>
        </form>
      </div>

      <div class="card">
        <h3 style="font-size:0.95rem;font-weight:800;margin-bottom:8px">🔒 KVKK Self-Servis & Hesap Güvenliği</h3>
        <div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:10px">
          KVKK Açık Rıza Onayı: <strong>${u && u.kvkkAcceptedAt ? new Date(u.kvkkAcceptedAt).toLocaleDateString('tr-TR') : 'Kayıt tarihinde onaylandı'}</strong>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-secondary btn-sm" id="v3-kvkk-export">📥 Verilerimi İndir (JSON)</button>
          <button type="button" class="btn btn-outline btn-sm" id="v3-global-logout">🚪 Tüm Cihazlardan Çıkış</button>
          ${ctx.isSiteAdmin() ? `<button type="button" class="btn btn-primary btn-sm" id="v3-profile-mfa">🔐 2FA Yönet</button>` : ''}
          <button type="button" class="btn btn-danger btn-sm" id="v3-kvkk-del-req">🗑️ Hesap Silme Talebi</button>
        </div>
      </div>`;
  }

  function bindProfileV3Events(ctx) {
    if (global.PikModulesV4) global.PikModulesV4.bindWebPushEvents(ctx);
    document.getElementById('v3-notif-prefs-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const prefs = {
        events: fd.get('np_events') === 'on',
        announcements: fd.get('np_announcements') === 'on',
        chat: fd.get('np_chat') === 'on',
        teams: fd.get('np_teams') === 'on',
        workshop: fd.get('np_workshop') === 'on',
        polls: fd.get('np_polls') === 'on',
        quiet_start: fd.get('qs').toString(),
        quiet_end: fd.get('qe').toString()
      };
      await ctx.sb.from('profiles').update({ notification_prefs: prefs }).eq('id', ctx.currentUser().id);
      await ctx.syncFromCloud();
      ctx.showToast('Bildirim tercihleriniz kaydedildi! 🔔');
    });

    document.getElementById('v3-kvkk-export')?.addEventListener('click', () => {
      const u = ctx.currentUser();
      const payload = {
        exportedAt: new Date().toISOString(),
        profile: u,
        attendedEvents: (ctx.state.events || []).filter((e) => (e.attendees || []).includes(u.id)).map((e) => ({ title: e.title, date: e.date })),
        teamApplications: (ctx.state.teamApplications || []).filter((a) => a.userId === u.id)
      };
      ctx.downloadFile(`mcbu-pik-verilerim-${u.studentNo || 'uye'}.json`, JSON.stringify(payload, null, 2), 'application/json');
      ctx.showToast('Kişisel verileriniz JSON olarak indirildi! 📥');
    });

    document.getElementById('v3-global-logout')?.addEventListener('click', async () => {
      if (!await window.PikDialog.confirm('Açık olan tüm cihaz ve tarayıcılardan çıkış yapılsın mı?')) return;
      await ctx.sb.auth.signOut({ scope: 'global' });
      ctx.showToast('Tüm cihazlardan çıkış yapıldı.');
      window.location.reload();
    });

    document.getElementById('v3-profile-mfa')?.addEventListener('click', () => openMfaSetupModal(ctx));

    document.getElementById('v3-kvkk-del-req')?.addEventListener('click', async () => {
      const reason = await window.PikDialog.prompt('KVKK kapsamında hesabınızın anonimleştirilerek silinme talebiniz için kısa gerekçe:');
      if (reason === null) return;
      const { error } = await ctx.sb.from('account_deletion_requests').insert({
        user_id: ctx.currentUser().id,
        reason: reason.trim()
      });
      if (error) return ctx.showToast('Talep gönderilemedi: ' + error.message);
      ctx.sendLeadershipPush?.('🗑️ KVKK Hesap Silme Talebi', `${ctx.currentUser().name} hesap silme / anonimleştirme talebi gönderdi.`);
      ctx.showToast('KVKK hesap silme talebiniz Üst Yönetime iletildi.');
    });
  }

  // ========================================================================
  // 8. SAĞ ALT SABİT SİTE TAVSİYE & YORUM KUTUSU (ZİYARETÇİ + ÜYE + YÖNETİM)
  // ========================================================================
  function initSiteFeedbackWidget(getCtx) {
    const trigger = document.getElementById('btn-site-feedback');
    const panel = document.getElementById('site-feedback-panel');
    const closeBtn = document.getElementById('btn-close-site-fb');
    const form = document.getElementById('site-feedback-form');
    const listEl = document.getElementById('site-feedback-list');
    const nameEl = document.getElementById('site-fb-name');
    const catEl = document.getElementById('site-fb-cat');
    const msgEl = document.getElementById('site-fb-msg');
    if (!trigger || !panel || !form || !listEl) return;

    const catLabels = {
      tavsiye: ['badge-blue', '💡 Tavsiye'],
      yorum: ['badge-green', '💬 Yorum'],
      ozellik: ['badge-purple', '✨ Özellik'],
      hata: ['badge-red', '🐞 Hata']
    };

    async function loadFeedbackList() {
      const ctx = getCtx();
      if (!ctx.sb) {
        listEl.innerHTML = `<div style="font-size:0.76rem;color:var(--text-muted);text-align:center;padding:12px">Bağlantı hazır değil.</div>`;
        return;
      }
      const { data, error } = await ctx.sb
        .from('site_feedback')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(25);
      if (error) {
        listEl.innerHTML = `<div style="font-size:0.76rem;color:var(--text-muted);text-align:center;padding:12px">Yorumlar yüklenemedi.</div>`;
        return;
      }
      const rows = data || [];
      const me = ctx.currentUser ? ctx.currentUser() : null;
      const isLead = me && ctx.isSiteAdmin ? ctx.isSiteAdmin() : false;
      if (!rows.length) {
        listEl.innerHTML = `<div style="font-size:0.76rem;color:var(--text-muted);text-align:center;padding:14px">Henüz yorum veya tavsiye yok. İlk yorumu siz bırakın! ✨</div>`;
        return;
      }
      listEl.innerHTML = rows.map((r) => {
        const [bc, bl] = catLabels[r.category] || catLabels.tavsiye;
        const canDel = isLead || (me && r.user_id && r.user_id === me.id);
        const dt = r.created_at ? new Date(r.created_at).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }) : '';
        return `
          <div class="site-fb-item">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
              <strong style="font-size:0.78rem">${ctx.escapeHtml(r.sender_name || 'Anonim')}</strong>
              <div style="display:flex;align-items:center;gap:4px">
                <span class="badge ${bc}" style="font-size:0.65rem;padding:2px 6px">${bl}</span>
                <span style="font-size:0.68rem;color:var(--text-muted)">${ctx.escapeHtml(dt)}</span>
              </div>
            </div>
            <div style="color:var(--text-secondary);line-height:1.45;word-break:break-word">${ctx.escapeHtml(r.message)}</div>
            ${r.admin_reply ? `<div class="site-fb-reply"><strong>🛡️ Yönetim Yanıtı:</strong> ${ctx.escapeHtml(r.admin_reply)}</div>` : ''}
            ${(isLead || canDel) ? `
              <div style="display:flex;gap:6px;margin-top:6px">
                ${isLead ? `<button type="button" class="link-btn" style="font-size:0.72rem" data-sfb-reply="${r.id}">Yanıtla</button>` : ''}
                ${canDel ? `<button type="button" class="link-btn" style="font-size:0.72rem;color:var(--danger)" data-sfb-del="${r.id}">Sil</button>` : ''}
              </div>
            ` : ''}
          </div>`;
      }).join('');

      listEl.querySelectorAll('[data-sfb-reply]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-sfb-reply');
          const reply = await window.PikDialog.prompt('Yönetim yanıtınızı yazın:');
          if (reply === null) return;
          const { error: uErr } = await ctx.sb.from('site_feedback').update({ admin_reply: reply.trim() }).eq('id', id);
          if (uErr) return ctx.showToast('Yanıt kaydedilemedi: ' + uErr.message);
          ctx.showToast('Yanıt kaydedildi.');
          loadFeedbackList();
        });
      });

      listEl.querySelectorAll('[data-sfb-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!await window.PikDialog.confirm('Bu yorumu silmek istediğinize emin misiniz?')) return;
          const { error: dErr } = await ctx.sb.from('site_feedback').delete().eq('id', btn.getAttribute('data-sfb-del'));
          if (dErr) return ctx.showToast('Silinemedi: ' + dErr.message);
          ctx.showToast('Yorum silindi.');
          loadFeedbackList();
        });
      });
    }

    function togglePanel(forceOpen) {
      const willOpen = typeof forceOpen === 'boolean' ? forceOpen : panel.classList.contains('hidden');
      panel.classList.toggle('hidden', !willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (willOpen) {
        const ctx = getCtx();
        const me = ctx.currentUser ? ctx.currentUser() : null;
        if (me && nameEl && !nameEl.value) nameEl.value = me.name || '';
        loadFeedbackList();
      }
    }

    trigger.addEventListener('click', () => togglePanel());
    closeBtn?.addEventListener('click', () => togglePanel(false));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ctx = getCtx();
      if (!ctx.sb) return ctx.showToast('Sunucu bağlantısı bulunamadı.');
      const msg = (msgEl?.value || '').trim();
      if (msg.length < 5) return ctx.showToast('Lütfen en az 5 karakter yazın.');
      const me = ctx.currentUser ? ctx.currentUser() : null;
      const senderName = (nameEl?.value || '').trim() || (me ? me.name : 'Anonim Ziyaretçi');
      const category = catEl?.value || 'tavsiye';
      const { error } = await ctx.sb.from('site_feedback').insert({
        user_id: me ? me.id : null,
        sender_name: senderName.slice(0, 60),
        category,
        message: msg.slice(0, 1000),
        is_public: true
      });
      if (error) return ctx.showToast('Gönderilemedi: ' + error.message);
      if (msgEl) msgEl.value = '';
      ctx.showToast('Tavsiye / yorumunuz paylaşıldı! Teşekkürler 💙');
      loadFeedbackList();
    });
  }

  global.PikModulesV3 = {
    downloadFullClubIcs,
    renderEventsCalendar,
    bindCalendarControls,
    openWaitlistModal,
    openEventFeedbackModal,
    renderHubView,
    bindHubEvents,
    renderLeadershipSuite,
    bindLeadershipSuite,
    renderProfileV3Cards,
    bindProfileV3Events,
    initSiteFeedbackWidget
  };
})(window);
