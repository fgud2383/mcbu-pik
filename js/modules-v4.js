/* ==========================================================================
   MCBÜ PİK Portalı v4.0 — Canlı Takım Galerisi, Sponsorluk CRM,
   Kütüphane PDF & İlerleme, Filament Stok & Kuyruk, Toplu Katılım Belgesi
   & LinkedIn Paylaşım, Oyunlaştırma Liderlik Tablosu, Web Push (VAPID)
   ========================================================================== */

(function (global) {
  'use strict';

  function getCertSerialNo(eventObj, userObj) {
    const evYear = String(eventObj?.date || new Date().getFullYear()).slice(0, 4) || String(new Date().getFullYear());
    const evCode = String(eventObj?.id || '').replace(/-/g, '').slice(0, 6).toUpperCase();
    const usrCode = String(userObj?.id || '').replace(/-/g, '').slice(0, 6).toUpperCase();
    return `ETK-${evYear}-${evCode}-${usrCode}`;
  }

  function getCertVerifyUrl(serialNo) {
    const baseUrl = (global.PikSupabase && global.PikSupabase.redirectUrl)
      ? global.PikSupabase.redirectUrl.replace(/\/?$/, '/')
      : `${global.location.origin}${global.location.pathname.replace(/index\.html$/, '')}`;
    return `${baseUrl}?dogrula=${encodeURIComponent(serialNo)}`;
  }

  function getLinkedInCertUrl(eventObj, userObj) {
    const serialNo = getCertSerialNo(eventObj, userObj);
    const verifyUrl = getCertVerifyUrl(serialNo);
    const dt = String(eventObj?.date || '2026-01-01');
    const yr = dt.slice(0, 4) || '2026';
    const mo = String(parseInt(dt.slice(5, 7) || '1', 10));
    const params = new URLSearchParams({
      startTask: 'CERTIFICATION_NAME',
      name: `${eventObj.title} — Katılım Belgesi`,
      organizationName: 'Proje ve İnovasyon Kulübü (PİK)',
      issueYear: yr,
      issueMonth: mo,
      certId: serialNo,
      certUrl: verifyUrl
    });
    return `https://www.linkedin.com/profile/add?${params.toString()}`;
  }

  // ========================================================================
  // 1. TAKIM KAPTANLARI İÇİN CANLI GALERİ YÜKLEME (SUPABASE STORAGE)
  // ========================================================================
  async function compressImageToBlob(file, maxW = 1280) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Dosya okunamadı.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Görsel işlenemedi.'));
        img.onload = () => {
          const scale = Math.min(1, maxW / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const c2d = canvas.getContext('2d');
          c2d.drawImage(img, 0, 0, w, h);
          canvas.toBlob((blob) => {
            if (!blob) return reject(new Error('Görsel sıkıştırılamadı.'));
            resolve(blob);
          }, 'image/jpeg', 0.85);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function openTeamGalleryUploadModal(ctx, team) {
    ctx.openModal(`📸 ${team.name} — Galeriye Fotoğraf Ekle`, `
      <form id="v4-team-gallery-form">
        <div class="form-group">
          <label class="form-label">Prototip / Saha Fotoğrafı (JPG/PNG/WebP) *</label>
          <input type="file" id="v4-tg-file" class="form-input" accept="image/jpeg,image/png,image/webp" required />
          <div style="font-size:0.72rem;color:var(--text-muted);margin-top:4px">EXIF konum bilgisi otomatik temizlenir ve buluta yüklenir.</div>
        </div>
        <div class="form-group">
          <label class="form-label">Fotoğraf Açıklaması *</label>
          <input name="caption" class="form-input" maxlength="120" placeholder="Örn: TEKNOFEST İHA Prototip v2 Kanat Testi" required />
        </div>
        <button type="submit" class="btn btn-primary btn-full" id="v4-tg-submit">☁️ Yükle ve Yayınla</button>
      </form>
    `);

    document.getElementById('v4-team-gallery-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fileInp = document.getElementById('v4-tg-file');
      const file = fileInp?.files?.[0];
      if (!file) return ctx.showToast('Lütfen bir fotoğraf seçin.');
      const fd = new FormData(e.target);
      const caption = fd.get('caption').toString().trim();
      const btn = document.getElementById('v4-tg-submit');
      if (btn) { btn.disabled = true; btn.textContent = 'Yükleniyor...'; }
      try {
        const blob = await compressImageToBlob(file, 1280);
        const path = `team-gallery/${team.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
        const { error: upErr } = await ctx.sb.storage.from('club-docs').upload(path, blob, {
          contentType: 'image/jpeg',
          upsert: false
        });
        if (upErr) throw upErr;
        const { data: pub } = ctx.sb.storage.from('club-docs').getPublicUrl(path);
        const { error: insErr } = await ctx.sb.from('team_gallery_photos').insert({
          team_id: team.id,
          image_url: pub.publicUrl,
          caption,
          uploaded_by: ctx.currentUser().id
        });
        if (insErr) throw insErr;
        await ctx.logAudit('Takım Galerisi', `${team.name} galerisine fotoğraf eklendi: ${caption}`);
        await (ctx.syncSlice ? ctx.syncSlice("gallery") : ctx.syncFromCloud());
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast('Fotoğraf takım galerisine eklendi! 📸');
      } catch (err) {
        if (btn) { btn.disabled = false; btn.textContent = '☁️ Yükle ve Yayınla'; }
        ctx.showToast('Yükleme başarısız: ' + (err.message || err));
      }
    });
  }

  async function deleteTeamGalleryPhoto(ctx, photoId) {
    if (!await window.PikDialog.confirm('Bu galeri fotoğrafını silmek istediğinize emin misiniz?')) return;
    const { error } = await ctx.sb.from('team_gallery_photos').delete().eq('id', photoId);
    if (error) return ctx.showToast('Silinemedi: ' + error.message);
    await ctx.syncFromCloud();
    ctx.renderCurrentView();
    ctx.showToast('Fotoğraf galeriden kaldırıldı.');
  }

  async function hydrateLandingTeamGalleries(sb) {
    if (!sb) return;
    try {
      const { data } = await sb.from('team_gallery_photos').select('*').order('created_at', { ascending: false }).limit(24);
      if (!data || !data.length) return;
      ['vorion-robotics', 'a2-stardust', 'uartek-rover'].forEach((slug) => {
        const rows = data.filter((r) => r.team_id === slug).slice(0, 3);
        if (!rows.length) return;
        const card = document.querySelector(`[data-apply-team-landing="${slug}"]`)?.closest('.landing-team-card');
        const strip = card?.querySelector('.team-gallery-strip');
        if (!strip) return;
        rows.reverse().forEach((r) => {
          const fig = document.createElement('figure');
          fig.className = 'team-gallery-tile';
          const img = document.createElement('img');
          img.src = r.image_url;
          img.alt = r.caption || slug;
          img.loading = 'lazy';
          const cap = document.createElement('figcaption');
          cap.textContent = r.caption || 'Canlı Galeri';
          fig.appendChild(img);
          fig.appendChild(cap);
          strip.prepend(fig);
        });
      });
    } catch (_) {}
  }

  // ========================================================================
  // 2. KURUMSAL SPONSORLUK & TEKLİF MODÜLÜ (LANDING FORM + ADMIN CRM)
  // ========================================================================
  function initLandingSponsorForm(getCtx) {
    const form = document.getElementById('landing-sponsor-form');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ctx = getCtx();
      if (!ctx.sb) return ctx.showToast('Sunucu bağlantısı hazır değil.');
      const fd = new FormData(form);
      const payload = {
        company_name: fd.get('company_name').toString().trim(),
        contact_name: fd.get('contact_name').toString().trim(),
        contact_email: fd.get('contact_email').toString().trim(),
        contact_phone: fd.get('contact_phone').toString().trim(),
        support_type: fd.get('support_type').toString(),
        target_team: fd.get('target_team').toString(),
        estimated_value: fd.get('estimated_value').toString().trim(),
        offer_details: fd.get('offer_details').toString().trim()
      };
      const btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = 'Gönderiliyor...'; }
      const { error } = await ctx.sb.from('sponsorship_offers').insert(payload);
      if (btn) { btn.disabled = false; btn.textContent = '🤝 Sponsorluk Teklifini Gönder'; }
      if (error) return ctx.showToast('Gönderilemedi: ' + error.message);
      form.reset();
      ctx.showToast('Sponsorluk teklifiniz kulüp yönetimine iletildi! En kısa sürede dönüş yapılacaktır. 🤝');
    });
  }

  function renderSponsorCrmCard(ctx) {
    if (!ctx.isSiteAdmin()) return '';
    const offers = ctx.state.v4?.sponsorshipOffers || [];
    const stageLabels = {
      ilk_temas: ['badge-blue', '📩 İlk Temas'],
      gorusme: ['badge-amber', '💬 Görüşme'],
      onaylandi: ['badge-green', '✓ Onaylandı'],
      reddedildi: ['badge-red', '✕ Reddedildi']
    };
    const typeLabels = { nakdi: '💰 Nakdi', malzeme: '📦 Malzeme', egitim: '🎓 Eğitim/Mentor', karma: '🤝 Karma' };
    return `
      <div class="card" style="margin-top:14px">
        <div class="section-header" style="margin-bottom:10px">
          <div>
            <h3 class="section-title">🤝 Kurumsal Sponsorluk & Teklif CRM (${offers.length})</h3>
            <p style="font-size:0.76rem;color:var(--text-muted)">Tanıtım sayfasından gelen firma sponsorluk ve malzeme destek teklifleri</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="v4-btn-export-sponsors">📥 CSV İndir</button>
        </div>
        ${offers.length ? offers.map((o) => {
          const [sc, sl] = stageLabels[o.stage] || stageLabels.ilk_temas;
          return `
            <div class="card" style="background:var(--bg-subtle);margin-bottom:8px;padding:12px">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
                <div>
                  <strong style="font-size:0.9rem">${ctx.escapeHtml(o.company_name)}</strong>
                  <span class="badge ${sc}" style="margin-left:6px">${sl}</span>
                  <span class="badge badge-gray">${typeLabels[o.support_type] || o.support_type}</span>
                  <span class="badge badge-purple">${ctx.escapeHtml(o.target_team)}</span>
                  <div style="font-size:0.74rem;color:var(--text-muted);margin-top:3px">
                    Yetkili: <strong>${ctx.escapeHtml(o.contact_name)}</strong> • ${ctx.escapeHtml(o.contact_email)}${o.contact_phone ? ' • ' + ctx.escapeHtml(o.contact_phone) : ''}${o.estimated_value ? ' • Tahmini: ' + ctx.escapeHtml(o.estimated_value) : ''}
                  </div>
                </div>
                <div style="display:flex;gap:6px;align-items:center">
                  <select class="form-select" style="padding:5px 8px;font-size:0.74rem;width:auto" data-v4-sp-stage="${o.id}">
                    ${Object.entries(stageLabels).map(([k, v]) => `<option value="${k}" ${o.stage === k ? 'selected' : ''}>${v[1]}</option>`).join('')}
                  </select>
                  <button type="button" class="btn btn-secondary btn-sm" data-v4-sp-note="${o.id}">📝 Not</button>
                  <button type="button" class="btn btn-danger btn-sm" data-v4-sp-del="${o.id}">Sil</button>
                </div>
              </div>
              <p style="font-size:0.8rem;color:var(--text-secondary);margin-top:6px;line-height:1.45">${ctx.escapeHtml(o.offer_details)}</p>
              ${o.internal_notes ? `<div style="font-size:0.74rem;color:var(--brand-primary);margin-top:5px"><strong>Yönetim Notu:</strong> ${ctx.escapeHtml(o.internal_notes)}</div>` : ''}
            </div>`;
        }).join('') : `<div style="font-size:0.8rem;color:var(--text-muted)">Henüz gelen sponsorluk teklifi yok.</div>`}
      </div>`;
  }

  function bindSponsorCrmEvents(ctx, rootEl) {
    if (!ctx.isSiteAdmin()) return;
    rootEl.querySelectorAll('[data-v4-sp-stage]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const { error } = await ctx.sb.from('sponsorship_offers').update({ stage: sel.value, updated_at: new Date().toISOString() }).eq('id', sel.getAttribute('data-v4-sp-stage'));
        if (error) return ctx.showToast('Güncellenemedi: ' + error.message);
        await (ctx.syncSlice ? ctx.syncSlice("sponsors") : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('Sponsorluk aşaması güncellendi.');
      });
    });
    rootEl.querySelectorAll('[data-v4-sp-note]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-v4-sp-note');
        const cur = (ctx.state.v4?.sponsorshipOffers || []).find((x) => x.id === id);
        const note = await window.PikDialog.prompt('İç yönetim notu:', cur?.internal_notes || '');
        if (note === null) return;
        await ctx.sb.from('sponsorship_offers').update({ internal_notes: note.trim(), updated_at: new Date().toISOString() }).eq('id', id);
        await ctx.syncFromCloud();
        ctx.renderCurrentView();
        ctx.showToast('Not kaydedildi.');
      });
    });
    rootEl.querySelectorAll('[data-v4-sp-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!await window.PikDialog.confirm('Bu sponsorluk kaydını silmek istiyor musunuz?')) return;
        await ctx.sb.from('sponsorship_offers').delete().eq('id', btn.getAttribute('data-v4-sp-del'));
        await ctx.syncFromCloud();
        ctx.renderCurrentView();
        ctx.showToast('Kayıt silindi.');
      });
    });
    document.getElementById('v4-btn-export-sponsors')?.addEventListener('click', () => {
      const offers = ctx.state.v4?.sponsorshipOffers || [];
      const rows = [['Firma', 'Yetkili', 'E-posta', 'Telefon', 'Tür', 'Hedef Takım', 'Aşama', 'Teklif', 'Not']];
      offers.forEach((o) => rows.push([o.company_name, o.contact_name, o.contact_email, o.contact_phone, o.support_type, o.target_team, o.stage, o.offer_details, o.internal_notes]));
      const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');
      ctx.downloadFile('mcbu-pik-sponsorluk-crm.csv', csv, 'text/csv;charset=utf-8;');
    });
  }

  // ========================================================================
  // 3. KÜTÜPHANE PDF YÜKLEME & FAVORİ / TAMAMLADIM İLERLEMESİ
  // ========================================================================
  function openWikiPdfUploadModal(ctx) {
    if (!ctx.isClubStaff()) return;
    ctx.openModal('📄 Kütüphaneye Ders Notu PDF Yükle', `
      <form id="v4-wiki-pdf-form">
        <div class="form-group"><label class="form-label">Ders / Kitap Başlığı *</label><input name="title" class="form-input" placeholder="Örn: SolidWorks Montaj Ders Notu (PDF)" required /></div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Kategori</label>
            <select name="category" class="form-select">
              <option>Yapay Zeka & Prompt Yazma</option>
              <option>Elektrik Devreleri</option>
              <option>Mantık Devreleri</option>
              <option>CAD & Mekanik</option>
              <option>Elektronik & PCB</option>
              <option>Gömülü Yazılım</option>
              <option>İHA & Otonom Uçuş</option>
              <option>Rover & Otonomi</option>
              <option>Atölye & 3D Baskı</option>
              <option>Yazılım & Araçlar</option>
            </select>
          </div>
          <div class="form-group"><label class="form-label">PDF Dosyası (Maks. 25 MB) *</label><input type="file" id="v4-wiki-pdf-file" class="form-input" accept="application/pdf" required /></div>
        </div>
        <div class="form-group"><label class="form-label">Kısa Özet</label><textarea name="summary" class="form-textarea" placeholder="Bu PDF içeriğinde neler var?"></textarea></div>
        <button type="submit" class="btn btn-primary btn-full" id="v4-wiki-pdf-submit">☁️ PDF Yükle ve Yayınla</button>
      </form>
    `);

    document.getElementById('v4-wiki-pdf-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = document.getElementById('v4-wiki-pdf-file')?.files?.[0];
      if (!file) return ctx.showToast('Lütfen bir PDF dosyası seçin.');
      if (file.size > 25 * 1024 * 1024) return ctx.showToast('PDF boyutu 25 MB sınırını aşamaz.');
      const fd = new FormData(e.target);
      const btn = document.getElementById('v4-wiki-pdf-submit');
      if (btn) { btn.disabled = true; btn.textContent = 'PDF Yükleniyor...'; }
      try {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `wiki-pdfs/${Date.now()}-${safeName}`;
        const { error: upErr } = await ctx.sb.storage.from('club-docs').upload(path, file, {
          contentType: 'application/pdf',
          upsert: false
        });
        if (upErr) throw upErr;
        const { data: pub } = ctx.sb.storage.from('club-docs').getPublicUrl(path);
        const { error: insErr } = await ctx.sb.from('knowledge_resources').insert({
          title: fd.get('title').toString().trim(),
          category: fd.get('category').toString(),
          resource_type: 'doc',
          summary: fd.get('summary').toString().trim(),
          external_url: pub.publicUrl,
          tags: ['PDF', 'Kulüp Notu'],
          created_by: ctx.currentUser().id
        });
        if (insErr) throw insErr;
        await (ctx.syncSlice ? ctx.syncSlice('wiki') : ctx.syncFromCloud());
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast('PDF ders notu kütüphaneye yüklendi! 📄');
      } catch (err) {
        if (btn) { btn.disabled = false; btn.textContent = '☁️ PDF Yükle ve Yayınla'; }
        ctx.showToast('PDF yüklenemedi: ' + (err.message || err));
      }
    });
  }

  async function toggleWikiProgress(ctx, resourceId, field) {
    const me = ctx.currentUser();
    const list = ctx.state.v4?.knowledgeProgress || [];
    const existing = list.find((p) => p.resource_id === resourceId && p.user_id === me.id);
    const nextFav = field === 'favorite' ? !(existing?.is_favorite) : Boolean(existing?.is_favorite);
    const nextDone = field === 'completed' ? !(existing?.is_completed) : Boolean(existing?.is_completed);
    const { error } = await ctx.sb.from('knowledge_progress').upsert({
      resource_id: resourceId,
      user_id: me.id,
      is_favorite: nextFav,
      is_completed: nextDone,
      completed_at: nextDone ? new Date().toISOString() : null,
      updated_at: new Date().toISOString()
    }, { onConflict: 'resource_id,user_id' });
    if (error) return ctx.showToast('Güncellenemedi: ' + error.message);
    await (ctx.syncSlice ? ctx.syncSlice('wiki') : ctx.syncFromCloud());
    ctx.renderCurrentView();
    if (field === 'completed') ctx.showToast(nextDone ? 'Kaynak tamamlandı olarak işaretlendi! ✅' : 'Tamamlandı işareti kaldırıldı.');
    else ctx.showToast(nextFav ? 'Favorilere eklendi ⭐' : 'Favorilerden çıkarıldı.');
  }

  function renderLearningProgressCard(ctx) {
    const me = ctx.currentUser();
    const total = (ctx.state.v3?.wiki || []).length;
    const myProg = (ctx.state.v4?.knowledgeProgress || []).filter((p) => p.user_id === me.id);
    const done = myProg.filter((p) => p.is_completed).length;
    const favs = myProg.filter((p) => p.is_favorite).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const g = computeMemberGamification(ctx, me);
    return `
      <div class="card">
        <div class="section-header" style="margin-bottom:8px">
          <h3 style="font-size:0.95rem;font-weight:800">📚 Öğrenme İlerlemem & Dönem Rozetlerim</h3>
          <span class="badge badge-blue">🏆 ${g.score} Puan</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:5px">
          <span>Tamamlanan Eğitim: <strong>${done} / ${total}</strong> (%${pct})</span>
          <span>⭐ Favori: <strong>${favs}</strong></span>
        </div>
        <div style="height:8px;border-radius:999px;background:var(--bg-elevated);overflow:hidden;margin-bottom:10px">
          <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#1d4ed8,#38bdf8)"></div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${g.badges.length ? g.badges.map((b) => `<span class="badge badge-amber">${ctx.escapeHtml(b)}</span>`).join('') : `<span style="font-size:0.76rem;color:var(--text-muted)">Etkinlik, görev ve kütüphane tamamladıkça rozetler burada açılır.</span>`}
        </div>
      </div>`;
  }

  // ========================================================================
  // 4. ENDER 3 V2 NEO FİLAMENT MAKARA STOĞU & BASKI KUYRUĞU
  // ========================================================================
  function renderFilamentSpoolsCard(ctx) {
    const spools = ctx.state.v4?.filamentSpools || [];
    const bookings = (ctx.state.workshop?.machineBookings || []).filter((b) => b.status === 'booked');
    const isAdmin = ctx.isSiteAdmin();
    return `
      <div class="card" style="margin-bottom:14px">
        <div class="section-header" style="margin-bottom:10px">
          <div>
            <h3 class="section-title">🧵 Ender 3 V2 Neo Filament Makara Stoğu & Baskı Kuyruğu</h3>
            <p style="font-size:0.76rem;color:var(--text-muted)">3D baskı randevusu alındığında tahmini gramaj seçilen makaradan otomatik düşülür.</p>
          </div>
          ${isAdmin ? `<button type="button" class="btn btn-primary btn-sm" id="v4-btn-add-spool">+ Yeni Makara</button>` : ''}
        </div>
        <div class="grid-2" style="margin-bottom:12px">
          ${spools.map((sp) => {
            const pct = Math.max(0, Math.min(100, Math.round((sp.remaining_grams / Math.max(1, sp.initial_grams)) * 100)));
            const low = sp.remaining_grams < 200;
            return `
              <div class="card" style="background:var(--bg-subtle);padding:12px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                  <strong style="font-size:0.86rem">${ctx.escapeHtml(sp.name)}</strong>
                  <span class="badge ${low ? 'badge-red' : 'badge-green'}">${sp.remaining_grams}g / ${sp.initial_grams}g</span>
                </div>
                <div style="font-size:0.74rem;color:var(--text-muted);margin-bottom:6px">${ctx.escapeHtml(sp.material)} • ${ctx.escapeHtml(sp.color)} • ~${sp.cost_per_kg} ₺/kg</div>
                <div style="height:7px;border-radius:999px;background:var(--bg-elevated);overflow:hidden">
                  <div style="height:100%;width:${pct}%;background:${low ? '#ef4444' : '#2563eb'}"></div>
                </div>
                ${isAdmin ? `<div style="margin-top:8px;display:flex;gap:6px"><button type="button" class="btn btn-secondary btn-sm" data-v4-refill-spool="${sp.id}">🔄 1000g Yenile</button></div>` : ''}
              </div>`;
          }).join('') || `<div style="font-size:0.78rem;color:var(--text-muted)">Kayıtlı makara yok.</div>`}
        </div>
        <div style="font-size:0.8rem;font-weight:800;margin-bottom:6px">📋 Aktif Baskı Kuyruğu (${bookings.length})</div>
        ${bookings.length ? bookings.slice(0, 6).map((b, idx) => {
          const u = ctx.state.users.find((x) => x.id === b.user_id);
          const sp = spools.find((s) => s.id === b.spool_id);
          const estCost = sp && b.estimated_grams ? ((b.estimated_grams / 1000) * Number(sp.cost_per_kg || 650)).toFixed(1) : null;
          return `
            <div class="audit-item">
              <div>
                <strong>#${idx + 1} ${ctx.escapeHtml(u ? u.name : 'Üye')}</strong> — ${ctx.escapeHtml(b.purpose || '3D Baskı')}
                <div style="font-size:0.72rem;color:var(--text-muted)">${b.estimated_grams || 0}g ${ctx.escapeHtml(b.filament_type || '')}${estCost ? ` (~${estCost} ₺)` : ''}</div>
              </div>
              ${(isAdmin || b.user_id === ctx.currentUser().id) ? `<button type="button" class="btn btn-primary btn-sm" data-v4-finish-print="${b.id}">✓ Bitti & Sıradakine Bildir</button>` : ''}
            </div>`;
        }).join('') : `<div style="font-size:0.76rem;color:var(--text-muted)">Kuyrukta bekleyen baskı yok.</div>`}
      </div>`;
  }

  function bindFilamentSpoolsEvents(ctx, rootEl) {
    document.getElementById('v4-btn-add-spool')?.addEventListener('click', () => {
      ctx.openModal('Yeni Filament Makarası Ekle', `
        <form id="v4-spool-form">
          <div class="form-group"><label class="form-label">Makara Adı *</label><input name="name" class="form-input" placeholder="Örn: PLA+ Beyaz #2" required /></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Malzeme</label><select name="material" class="form-select"><option>PLA+</option><option>PLA</option><option>PETG</option><option>ABS</option><option>TPU</option></select></div>
            <div class="form-group"><label class="form-label">Renk</label><input name="color" class="form-input" value="Siyah" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Başlangıç Gramaj</label><input name="grams" type="number" min="100" value="1000" class="form-input" required /></div>
            <div class="form-group"><label class="form-label">Birim Fiyat (₺/kg)</label><input name="cost" type="number" min="100" value="650" class="form-input" required /></div>
          </div>
          <button type="submit" class="btn btn-primary btn-full">Makarayı Kaydet</button>
        </form>
      `);
      document.getElementById('v4-spool-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const g = Number(fd.get('grams')) || 1000;
        const { error } = await ctx.sb.from('filament_spools').insert({
          name: fd.get('name').toString().trim(),
          material: fd.get('material').toString(),
          color: fd.get('color').toString().trim(),
          initial_grams: g,
          remaining_grams: g,
          cost_per_kg: Number(fd.get('cost')) || 650
        });
        if (error) return ctx.showToast('Eklenemedi: ' + error.message);
        await (ctx.syncSlice ? ctx.syncSlice('workshop') : ctx.syncFromCloud());
        ctx.closeModal();
        ctx.renderCurrentView();
        ctx.showToast('Yeni filament makarası eklendi! 🧵');
      });
    });

    rootEl.querySelectorAll('[data-v4-refill-spool]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-v4-refill-spool');
        await ctx.sb.from('filament_spools').update({ remaining_grams: 1000, initial_grams: 1000, status: 'active', updated_at: new Date().toISOString() }).eq('id', id);
        await (ctx.syncSlice ? ctx.syncSlice('workshop') : ctx.syncFromCloud());
        ctx.renderCurrentView();
        ctx.showToast('Makara stoğu 1000g olarak yenilendi.');
      });
    });

    rootEl.querySelectorAll('[data-v4-finish-print]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const bid = btn.getAttribute('data-v4-finish-print');
        const bookings = (ctx.state.workshop?.machineBookings || []).filter((b) => b.status === 'booked');
        await ctx.sb.from('machine_bookings').update({ status: 'completed' }).eq('id', bid);
        const nextBooking = bookings.find((b) => b.id !== bid);
        if (nextBooking) {
          const nextUser = ctx.state.users.find((u) => u.id === nextBooking.user_id);
          await ctx.logAudit('3D Baskı Kuyruğu', `Baskı tamamlandı. Sıradaki üye bilgilendirildi: ${nextUser ? nextUser.name : 'Üye'}`);
          if (ctx.sendWebPush) {
            ctx.sendWebPush([nextBooking.user_id], '🖨️ Ender 3 V2 Neo Sırası Sende!', `${nextBooking.purpose || '3D baskın'} için yazıcı hazır.`, './index.html?portal=1');
          }
          ctx.showToast(`Baskı tamamlandı! Sıradaki üye (${nextUser ? nextUser.name : 'Üye'}) bildirildi 🖨️`);
        } else {
          ctx.showToast('Baskı tamamlandı olarak işaretlendi! 🖨️');
        }
        await (ctx.syncSlice ? ctx.syncSlice('workshop') : ctx.syncFromCloud());
        ctx.renderCurrentView();
      });
    });
  }

  // ========================================================================
  // 5. TOPLU KATILIM BELGESİ YÖNETİMİ (ETK-2026-...) & LİNKEDİN PAYLAŞIM
  // ========================================================================
  function openBulkCertificatesModal(ctx, ev) {
    if (!ctx.isClubStaff()) return;
    const attendeeIds = Array.from(new Set([
      ...(ev.attendees || []),
      ...(ctx.state.eventWaivers || []).filter((w) => w.eventId === ev.id).map((w) => w.userId)
    ]));
    const rows = attendeeIds.map((uid) => {
      const u = ctx.state.users.find((x) => x.id === uid);
      if (!u) return null;
      const serial = getCertSerialNo(ev, u);
      const url = getCertVerifyUrl(serial);
      const qrOk = Boolean(ctx.getUserEventWaiver(ev.id, u.id));
      return { u, serial, url, qrOk };
    }).filter(Boolean);

    ctx.openModal(`📜 Toplu Katılım Belgeleri — ${ev.title}`, `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">
        <span style="font-size:0.8rem;color:var(--text-muted)">Toplam <strong>${rows.length}</strong> katılımcı belgesi</span>
        <button type="button" class="btn btn-secondary btn-sm" id="v4-btn-export-certs-csv">📥 Seri No Listesi (CSV)</button>
      </div>
      <div style="max-height:360px;overflow-y:auto">
        ${rows.map((r) => `
          <div class="audit-item" style="gap:8px">
            <div style="min-width:0">
              <strong style="font-size:0.84rem">${ctx.escapeHtml(r.u.name)}</strong>
              ${r.qrOk ? `<span class="badge badge-green">✓ QR Onaylı</span>` : `<span class="badge badge-gray">Kayıtlı</span>`}
              <div style="font-size:0.72rem;color:var(--text-muted)">Seri No: <code>${ctx.escapeHtml(r.serial)}</code></div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-v4-copy-url="${ctx.escapeHtml(r.url)}">🔗 Linki Kopyala</button>
          </div>
        `).join('') || `<div class="empty-state">Henüz katılımcı yok.</div>`}
      </div>
    `);

    document.querySelectorAll('[data-v4-copy-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigator.clipboard?.writeText(btn.getAttribute('data-v4-copy-url'));
        ctx.showToast('Doğrulama linki kopyalandı! 🔗');
      });
    });

    document.getElementById('v4-btn-export-certs-csv')?.addEventListener('click', () => {
      const csvRows = [['Ad Soyad', 'Bölüm', 'Seri No', 'QR Onay', 'Doğrulama Linki']];
      rows.forEach((r) => csvRows.push([r.u.name, r.u.department, r.serial, r.qrOk ? 'Evet' : 'Hayır', r.url]));
      const csv = '\uFEFF' + csvRows.map((x) => x.map((c) => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');
      ctx.downloadFile(`katilim-belgeleri-${ev.date || 'etkinlik'}.csv`, csv, 'text/csv;charset=utf-8;');
    });
  }

  // ========================================================================
  // 6. OYUNLAŞTIRMA: DÖNEMLİK AKTİFLİK ROZETLERİ & LİDERLİK TABLOSU
  // ========================================================================
  function computeMemberGamification(ctx, u) {
    const eventsCount = (ctx.state.events || []).filter((e) => (e.attendees || []).includes(u.id)).length;
    const tasksDone = (ctx.state.tasks || []).filter((t) => t.assigneeId === u.id && t.status === 'done').length;
    const wsSessions = (ctx.state.workshop?.sessions || []).filter((s) => s.user_id === u.id).length;
    const cleanDone = (ctx.state.workshop?.cleaningRoster || []).filter((c) => c.assignee_id === u.id && c.status === 'approved').length;
    const wikiDone = (ctx.state.v4?.knowledgeProgress || []).filter((p) => p.user_id === u.id && p.is_completed).length;
    const hasTeamOrPitch = (Array.isArray(u.memberTeams) && u.memberTeams.length > 0) ||
      (ctx.state.v3?.pitches || []).some((p) => p.author_id === u.id);

    const badges = [];
    if (eventsCount >= 10) badges.push('📅 10+ Etkinlik');
    else if (eventsCount >= 3) badges.push('📅 Aktif Katılımcı');
    if (wsSessions >= 3) badges.push('🏭 Atölye Ustası');
    if (cleanDone >= 1) badges.push('🧹 Temizlik Kahramanı');
    if (hasTeamOrPitch) badges.push('🚀 İlk Prototip');
    if (wikiDone >= 5) badges.push('📚 Bilgi Avcısı');
    if (tasksDone >= 5) badges.push('🏆 Görev Lideri');

    const score = eventsCount * 15 + tasksDone * 20 + wsSessions * 10 + cleanDone * 25 + wikiDone * 5 + (hasTeamOrPitch ? 30 : 0);
    return { score, badges, eventsCount, tasksDone, wsSessions, wikiDone };
  }

  function renderLeaderboardView(ctx) {
    const ranked = (ctx.state.users || [])
      .filter((u) => u.status === 'active')
      .map((u) => ({ u, g: computeMemberGamification(ctx, u) }))
      .sort((a, b) => b.g.score - a.g.score)
      .slice(0, 15);
    const medals = ['🥇', '🥈', '🥉'];
    return `
      <div class="card">
        <div class="section-header" style="margin-bottom:10px">
          <div>
            <h3 class="section-title">🏆 Dönemlik Aktiflik Liderlik Tablosu & Dijital Rozetler</h3>
            <p style="font-size:0.78rem;color:var(--text-muted)">Etkinlik katılımı, tamamlanan görevler, atölye katkısı ve kütüphane ilerlemesine göre otomatik hesaplanır.</p>
          </div>
        </div>
        ${ranked.map((item, idx) => `
          <div class="audit-item" style="gap:10px;padding:10px 4px">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              <strong style="width:26px;text-align:center;font-size:1rem">${medals[idx] || `#${idx + 1}`}</strong>
              <div style="min-width:0">
                <div style="font-weight:800;font-size:0.88rem">${ctx.escapeHtml(item.u.name)}</div>
                <div style="font-size:0.72rem;color:var(--text-muted)">${ctx.escapeHtml(item.u.department || '')}</div>
                <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">
                  ${item.g.badges.map((b) => `<span class="badge badge-amber" style="font-size:0.65rem">${ctx.escapeHtml(b)}</span>`).join('')}
                </div>
              </div>
            </div>
            <span class="badge badge-blue" style="font-size:0.82rem;white-space:nowrap">⭐ ${item.g.score} Puan</span>
          </div>
        `).join('') || `<div class="empty-state">Henüz puan verisi yok.</div>`}
      </div>`;
  }

  // ========================================================================
  // 7. GERÇEK MOBİL WEB PUSH BİLDİRİMLERİ (VAPID + PUSHMANAGER)
  // ========================================================================
  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = global.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  function renderWebPushCard(ctx) {
    const me = ctx.currentUser();
    const mySubs = (ctx.state.v4?.pushSubscriptions || []).filter((s) => s.user_id === me.id);
    const hasVapid = Boolean(ctx.state.settings?.vapidPublicKey);
    const isAdmin = ctx.isSiteAdmin();
    return `
      <div class="card">
        <div class="section-header" style="margin-bottom:8px">
          <h3 style="font-size:0.95rem;font-weight:800">📲 Gerçek Mobil Push Bildirimleri (VAPID)</h3>
          <span class="badge ${mySubs.length ? 'badge-green' : 'badge-gray'}">${mySubs.length ? `✓ ${mySubs.length} Cihaz Aktif` : 'Kapalı'}</span>
        </div>
        <p style="font-size:0.76rem;color:var(--text-muted);margin-bottom:10px">
          Site kapalıyken bile yedek liste yükseltmesi, 22:00 atölye çıkış hatırlatması, yeni etkinlik ve DM bildirimlerini telefonunuza alın.
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary btn-sm" id="v4-btn-enable-push" ${!hasVapid ? 'title="Önce VAPID genel anahtarı tanımlanmalıdır"' : ''}>🔔 Bu Cihazda Push Aç</button>
          ${isAdmin ? `<button type="button" class="btn btn-secondary btn-sm" id="v4-btn-set-vapid">🔑 VAPID Anahtarı Ayarla</button>` : ''}
        </div>
      </div>`;
  }

  function bindWebPushEvents(ctx) {
    document.getElementById('v4-btn-enable-push')?.addEventListener('click', async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in global)) {
        return ctx.showToast('Bu tarayıcı Web Push bildirimlerini desteklemiyor.');
      }
      const vapidKey = (ctx.state.settings?.vapidPublicKey || '').trim();
      if (!vapidKey) {
        return ctx.showToast('VAPID Public Key henüz yönetici tarafından girilmemiş. Profil → VAPID Anahtarı Ayarla kısmından ekleyebilirsiniz.');
      }
      try {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') return ctx.showToast('Bildirim izni verilmedi.');
        const reg = await navigator.serviceWorker.ready;
        if (!reg.pushManager) {
          return ctx.showToast('Bu cihazda Web Push için uygulamayı önce Ana Ekrana Ekle (PWA) ile kurmalısınız.');
        }
        const appServerKey = urlBase64ToUint8Array(vapidKey);
        let sub = await reg.pushManager.getSubscription();
        if (sub) {
          try {
            await sub.unsubscribe();
          } catch (_) {}
        }
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appServerKey
        });
        const j = sub.toJSON();
        const { error } = await ctx.sb.from('push_subscriptions').upsert({
          user_id: ctx.currentUser().id,
          endpoint: j.endpoint,
          p256dh: j.keys?.p256dh || '',
          auth_key: j.keys?.auth || '',
          user_agent: (navigator.userAgent || '').slice(0, 180)
        }, { onConflict: 'endpoint' });
        if (error) throw error;
        await ctx.syncFromCloud();
        ctx.renderCurrentView();
        ctx.showToast('Gerçek Web Push bildirimleri bu cihazda etkinleştirildi! 🔔');
      } catch (err) {
        ctx.showToast('Push abonelik hatası: ' + (err.message || err));
      }
    });

    document.getElementById('v4-btn-set-vapid')?.addEventListener('click', async () => {
      if (!ctx.isSiteAdmin()) return;
      const cur = ctx.state.settings?.vapidPublicKey || '';
      const val = await window.PikDialog.prompt('VAPID Public Key (Base64URL) girin:', cur);
      if (val === null) return;
      const { error } = await ctx.sb.from('site_settings').update({ vapid_public_key: val.trim() }).eq('id', 1);
      if (error) return ctx.showToast('Kaydedilemedi: ' + error.message);
      await ctx.syncFromCloud();
      ctx.renderCurrentView();
      ctx.showToast('VAPID Public Key kaydedildi! 🔑');
    });
  }

  global.PikModulesV4 = {
    getCertSerialNo,
    getCertVerifyUrl,
    getLinkedInCertUrl,
    openTeamGalleryUploadModal,
    deleteTeamGalleryPhoto,
    hydrateLandingTeamGalleries,
    initLandingSponsorForm,
    renderSponsorCrmCard,
    bindSponsorCrmEvents,
    openWikiPdfUploadModal,
    toggleWikiProgress,
    renderLearningProgressCard,
    renderFilamentSpoolsCard,
    bindFilamentSpoolsEvents,
    openBulkCertificatesModal,
    computeMemberGamification,
    renderLeaderboardView,
    renderWebPushCard,
    bindWebPushEvents
  };
})(window);
