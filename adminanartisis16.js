(function() {
  "use strict";
  
  const ADMIN_UID = 'vurqzwjwtDdImEetZVFA9T5RVgS2';
  let db, auth;
  let allPosts = [];

  function initApp() {
    if (typeof firebase === 'undefined' || !firebase.apps || !firebase.auth) {
      setTimeout(initApp, 100); return;
    }
    
    const config = {
      apiKey: "AIzaSyBYFxqAvOo0T91L2bFrJ6kA_MnI4uR-sAA",
      authDomain: "anartiseis-7cad1.firebaseapp.com",
      databaseURL: "https://anartiseis-7cad1-default-rtdb.europe-west1.firebasedatabase.app",
      projectId: "anartiseis-7cad1"
    };

    const app = !firebase.apps.find(a => a.name === "AnartiseisAdminApp") 
                ? firebase.initializeApp(config, "AnartiseisAdminApp") 
                : firebase.app("AnartiseisAdminApp");
    
    db = app.database();
    auth = app.auth();

  const loadingEl = document.getElementById('loading-indicator');
    const loginFormEl = document.getElementById('login-form-area');
    if (loadingEl) loadingEl.style.display = 'block';
    if (loginFormEl) loginFormEl.style.display = 'none';

    const hideEl = (el) => {
      if (!el) return;
      if (el.style.display && el.style.display !== 'none') el.dataset.prevDisplay = el.style.display;
      el.style.display = 'none';
    };
    const showEl = (el, fallback = 'block') => {
      if (!el) return;
      el.style.display = el.dataset.prevDisplay || '';
      if (window.getComputedStyle(el).display === 'none') el.style.display = fallback;
    };

    auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
      .catch(() => {})
      .finally(() => {
        auth.onAuthStateChanged(user => {
          const adminPanelEl = document.getElementById('admin-panel');
          const loginBtn = document.getElementById('login-btn');
          const loginScreenEl = document.getElementById('login-screen')
            || document.getElementById('login-container')
            || document.getElementById('login-section')
            || document.getElementById('login-box');

          hideEl(loadingEl);
          if (loginBtn) {
            loginBtn.disabled = false;
            loginBtn.innerText = "Είσοδος στο Σύστημα";
          }

          if (user && user.uid === ADMIN_UID) {
            hideEl(loginFormEl);
            hideEl(loginScreenEl);
            showEl(adminPanelEl, 'block');
            fetchPosts();
          } else {
            if (user) {
              auth.signOut();
              if (typeof Swal !== 'undefined') {
                Swal.fire({ title: 'Απαγορεύεται', text: 'Δεν έχετε δικαιώματα διαχειριστή.', icon: 'error', target: document.body });
              } else {
                alert('Δεν έχετε δικαιώματα διαχειριστή.');
              }
            }
            if (db) db.ref('parent_posts').off('value');
            hideEl(adminPanelEl);
            showEl(loginScreenEl, 'block');
            showEl(loginFormEl, 'block');
          }
        });
      });
  }

  window.loginAdmin = () => {
    const email = document.getElementById('admin-email').value.trim();
    const pass = document.getElementById('admin-pass').value;
    const btn = document.getElementById('login-btn');
    if(!email || !pass) {
        if(typeof Swal !== 'undefined') Swal.fire({title: 'Σφάλμα', text: 'Συμπληρώστε στοιχεία', icon: 'warning', target: document.body});
        else alert('Συμπληρώστε στοιχεία');
        return;
    }
    
    btn.disabled = true; btn.innerText = "⏳ Σύνδεση...";
    auth.signInWithEmailAndPassword(email, pass).catch(e => {
      if(typeof Swal !== 'undefined') Swal.fire({title: 'Αποτυχία', text: 'Λάθος στοιχεία.', icon: 'error', target: document.body});
      else alert('Λάθος στοιχεία.');
      btn.disabled = false; btn.innerText = "Είσοδος στο Σύστημα";
    });
  };

window.logoutAdmin = () => {
    if (db) db.ref('parent_posts').off('value');
    auth.signOut();
  };

  function fetchPosts() {
    const postsRef = db.ref('parent_posts');
    postsRef.off('value');
    postsRef.on('value', snap => {
      allPosts = [];
      if (snap.exists()) {
        snap.forEach(child => {
          allPosts.push({ id: child.key, ...child.val() });
        });
        allPosts.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      }
      updateUI();
    });
  }
function toAdminThumbUrl(url) {
    if (!url || !/^https?:\/\//i.test(url)) return '';
    if (url.includes('/upload/')) {
      return url.replace(/\/upload\/(?:[^/]+\/)*(v\d+\/)/, '/upload/c_limit,w_480,f_auto,q_auto/$1');
    }
    return url;
  }

  function getSafeYouTubeUrl(url) {
    if (!url) return '';
    const m = String(url).match(/(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtube(?:-nocookie)?\.com\/(?:shorts\/|live\/|embed\/|v\/|watch\?(?:.*&)?v=)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
    return m && m[1] ? `https://www.youtube.com/watch?v=${m[1]}` : '';
  }

  function updateUI() {
    const checkedSet = new Set(Array.from(document.querySelectorAll('.cb-bulk:checked')).map(cb => cb.value));

    const pending = allPosts.filter(p => p.status === 'pending');
    const approved = allPosts.filter(p => p.status === 'approved');
    const rejected = allPosts.filter(p => p.status === 'rejected');

    document.getElementById('stat-total').innerText = allPosts.length;
    document.getElementById('stat-pending-dash').innerText = pending.length;
    document.getElementById('stat-approved-dash').innerText = approved.length;

    updateBadge('pending-badge', pending.length);
    updateBadge('approved-badge', approved.length);
    updateBadge('trash-badge', rejected.length);

    renderGrid('grid-pending', pending, 'pending', checkedSet);
    renderGrid('grid-approved', approved, 'approved', checkedSet);
    renderGrid('grid-rejected', rejected, 'rejected', checkedSet);
  }

  function updateBadge(id, count) {
    const el = document.getElementById(id);
    el.innerText = count;
    el.style.display = count > 0 ? 'inline-block' : 'none';
  }

  function renderGrid(containerId, posts, type, checkedSet = new Set()) {
    const container = document.getElementById(containerId);
    if (posts.length === 0) {
      container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #95a5a6; font-size: 16px; font-weight: bold;">Δεν υπάρχουν αναρτήσεις εδώ. 🎉</div>';
      return;
    }

    let html = '';
    const borderColors = { 'pending': 'var(--warning)', 'approved': 'var(--success)', 'rejected': 'var(--danger)' };

    posts.forEach(p => {
      const safeId = escapePlain(p.id);
      const isChecked = checkedSet.has(p.id) ? ' checked' : '';
      const dateStr = p.timestamp ? new Date(p.timestamp).toLocaleString('el-GR') : '—';

      const plainForCount = decodeEntities(String(p.content || '').replace(/\[READ_MORE\]/g, ' ').replace(/<[^>]*>?/gm, ' '));
      const wordCount = plainForCount.split(/\s+/).filter(w => w.length > 0).length;
      const readTime = Math.ceil(wordCount / 200) || 1;

      const safeThumb = toAdminThumbUrl(p.imageUrl);
      const safeYtUrl = getSafeYouTubeUrl(p.youtubeUrl);

      let imgHtml = '';
      if (safeThumb) {
        imgHtml = `
          <img src="${escapePlain(safeThumb)}" loading="lazy" decoding="async" class="post-img" onclick="window.openLightbox('${safeId}')">
          <div style="display:flex; gap:5px; margin-top:5px; margin-bottom:15px; flex-wrap: wrap;">
            <button class="btn" style="flex:2; font-size:11px; padding:4px; background:#f39c12; color:white; border:none; border-radius:3px; cursor:pointer;" onclick="window.openBlurTool('${safeId}')">🎨 Θόλωση</button>
            <button class="btn" style="flex:1; font-size:11px; padding:4px; background:#3498db; color:white; border:none; border-radius:3px; cursor:pointer;" onclick="window.downloadImg('${safeId}')">💾 Λήψη</button>
            <button class="btn btn-danger" style="flex:1; font-size:11px; padding:4px;" onclick="window.removePostImage('${safeId}')">🗑️ Αφαίρεση</button>
          </div>
        `;
      } else if (safeYtUrl) {
        imgHtml = `
          <div style="margin-bottom: 15px; text-align: center;">
            <a href="${escapePlain(safeYtUrl)}" target="_blank" rel="noopener noreferrer" style="background:#e74c3c; color:white; padding:8px 12px; border-radius:5px; text-decoration:none; display:inline-block; font-size:13px; font-weight:bold;">▶️ Προβολή Βίντεο YouTube</a>
            <div style="margin-top: 5px;">
              <button class="btn btn-danger" style="font-size:11px; padding:4px;" onclick="window.removePostVideo('${safeId}')">🗑️ Αφαίρεση Βίντεο</button>
            </div>
          </div>
        `;
      }

      let buttons = '';
      if (type === 'pending') {
        buttons = `<div style="display:flex; gap:10px; margin-top:10px;">
                    <button class="btn btn-success" style="flex:1;" onclick="updatePostStatus('${safeId}', 'approved')">Έγκριση ✅</button>
                    <button class="btn" style="flex:1; background: #f39c12; color: #fff; border: none; border-radius: 5px;" onclick="editPost('${safeId}')">Επεξεργασία ✏️</button>
                    <button class="btn btn-danger" style="flex:1;" onclick="updatePostStatus('${safeId}', 'rejected')">Απόρριψη ❌</button>
                   </div>`;
      } else if (type === 'approved') {
        buttons = `<div style="display:flex; gap:10px; margin-top:10px;">
                    <button class="btn" style="flex:1; background: #f39c12; color: #fff; border: none; border-radius: 5px;" onclick="editPost('${safeId}')">Επεξεργασία ✏️</button>
                    <button class="btn btn-outline" style="flex:1;" onclick="updatePostStatus('${safeId}', 'rejected')">Απόσυρση (Στον Κάδο) 🗑️</button>
                   </div>`;
      } else if (type === 'rejected') {
        buttons = `<div style="display:flex; gap:10px; margin-top:10px;">
                    <button class="btn btn-success" style="flex:1;" onclick="updatePostStatus('${safeId}', 'pending')">Επαναφορά ✅</button>
                    <button class="btn btn-danger" style="flex:1;" onclick="deletePost('${safeId}')">Διαγραφή 🔥</button>
                   </div>`;
      }

      const displayContent = sanitizePostHTML(p.content || '').replace(
        /\[READ_MORE\]/g,
        '<div style="margin: 14px 0; border-top: 2px dashed #e74c3c; text-align: center;"><span style="background: rgba(231,76,60,0.12); padding: 2px 10px; border-radius: 999px; color: #e74c3c; font-size: 11px; font-weight: bold; position: relative; top: -10px;">✂️ ΔΙΑΧΩΡΙΣΤΙΚΗ (Διαβάστε περισσότερα)</span></div>'
      );

      html += `
        <div class="post-card-admin" style="border-left: 5px solid ${borderColors[type]}; position: relative;">
          <button onclick="window.printSinglePost('${safeId}')" style="position: absolute; top: 15px; right: 35px; background: none; border: none; cursor: pointer; font-size: 20px; z-index: 10;" title="Εκτύπωση / Αποθήκευση PDF">🖨️</button>

          <input type="checkbox" class="cb-bulk cb-${type}" value="${safeId}"${isChecked} />
          <div style="margin-right: 45px; margin-bottom: 12px;">
            <h3 style="margin:0 0 5px 0; font-size:18px; color:var(--dark); padding-right: 15px;">${escapePlain(p.title || '')}</h3>
            <div style="font-size:13px; color:var(--primary); font-weight:bold;">Από: ${escapePlain(p.author || '')}</div>
            <div style="font-size:11px; color:var(--gray); display:flex; gap:10px; margin-top:5px; flex-wrap: wrap;">
              <span>📅 ${dateStr}</span>
              <span style="background: #e8f4f8; padding: 2px 6px; border-radius: 4px; color: #2980b9;">✍️ ${wordCount} λέξεις</span>
              <span style="background: #fef5e7; padding: 2px 6px; border-radius: 4px; color: #d35400;">⏱️ ~${readTime} λεπτά</span>
            </div>
          </div>
          ${imgHtml}
          <div class="caption-box">${displayContent}</div>
          ${p.adminNote ? `<div style="background: #f9f0ff; color: #8e44ad; padding: 8px; margin-top: 10px; border-radius: 4px; font-size: 12px; font-weight: bold; border: 1px dashed #8e44ad;">🔒 Σημείωση: ${escapePlain(p.adminNote)}</div>` : ''}
          ${buttons}
        </div>
      `;
    });
    container.innerHTML = html;
  }

  window.switchTab = (tabId) => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById('btn-' + tabId).classList.add('active');
    document.getElementById(tabId).classList.add('active');
  };

window.toggleSelectAll = (type) => {
    const masterCb = document.getElementById(`selectAll-${type}`) || (type === 'rejected' ? document.getElementById('selectAll-trash') : null);
    if (!masterCb) return;
    document.querySelectorAll(`.cb-${type}`).forEach(cb => cb.checked = masterCb.checked);
  };
window.bulkAction = (type, action) => {
    const checkboxes = document.querySelectorAll(`.cb-${type}:checked`);
    if (checkboxes.length === 0) {
        if(typeof Swal !== 'undefined') Swal.fire({title: 'Προσοχή', text: 'Επιλέξτε τουλάχιστον μία ανάρτηση.', icon: 'warning', target: document.body});
        else alert('Επιλέξτε τουλάχιστον μία ανάρτηση.');
        return;
    }
    
    let titleText = action === 'approved' ? 'Έγκριση' : action === 'rejected' ? 'Απόρριψη/Απόσυρση' : action === 'pending' ? 'Επαναφορά στα Εκκρεμή' : 'Οριστική Διαγραφή';

    if(typeof Swal !== 'undefined') {
        Swal.fire({
          title: `Επιβεβαίωση`,
          text: `Θα γίνει ${titleText} σε ${checkboxes.length} αναρτήσεις. Συνέχεια;`,
          icon: 'question',
          showCancelButton: true,
          confirmButtonText: 'Ναι', cancelButtonText: 'Ακύρωση',
          target: document.body
        }).then(result => {
          if (result.isConfirmed) executeBulk(checkboxes, action, type);
        });
    } else {
        if (confirm(`Θα γίνει ${titleText} σε ${checkboxes.length} αναρτήσεις. Συνέχεια;`)) {
            executeBulk(checkboxes, action, type);
        }
    }
  };

function executeBulk(checkboxes, action, type) {
      const updates = {};
      checkboxes.forEach(cb => {
        if (action === 'delete') updates[`parent_posts/${cb.value}`] = null;
        else updates[`parent_posts/${cb.value}/status`] = action;
      });

      checkboxes.forEach(cb => cb.checked = false);
      const masterCb = document.getElementById(`selectAll-${type}`) || (type === 'rejected' ? document.getElementById('selectAll-trash') : null);
      if (masterCb) masterCb.checked = false;

      db.ref().update(updates).then(() => {
        if (typeof Swal !== 'undefined') Swal.fire({ title: 'Ολοκληρώθηκε!', icon: 'success', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000, target: document.body });
      });
  }

window.updatePostStatus = (id, status) => {
    let msg = status === 'approved' ? 'Η ανάρτηση θα δημοσιευτεί στο Blog!' : status === 'rejected' ? 'Μεταφορά στον Κάδο;' : status === 'pending' ? 'Η ανάρτηση θα μεταφερθεί πίσω στα Εκκρεμή.' : '';
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            title: 'Επιβεβαίωση', text: msg, icon: 'question',
            showCancelButton: true, confirmButtonText: 'Ναι', cancelButtonText: 'Ακύρωση', target: document.body
        }).then((res) => {
            if(res.isConfirmed) {
                db.ref('parent_posts/' + id).update({status: status});
                Swal.fire({icon: 'success', title: 'Έγινε!', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000, target: document.body});
            }
        });
    } else {
        if(confirm(msg)) db.ref('parent_posts/' + id).update({status: status});
    }
  };

 window.deletePost = (id) => {
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            title: 'Οριστική Διαγραφή;', text: 'Η ενέργεια δεν αναιρείται.', icon: 'warning',
            showCancelButton: true, confirmButtonText: 'Διαγραφή', confirmButtonColor: '#e74c3c', cancelButtonText: 'Ακύρωση', target: document.body
        }).then((res) => {
            if(res.isConfirmed) db.ref('parent_posts/' + id).remove();
        });
    } else {
        if(confirm('Οριστική διαγραφή;')) db.ref('parent_posts/' + id).remove();
    }
  };

 function htmlToEditableText(rawHtml) {
    const withNewlines = String(rawHtml || '')
      .replace(/\[READ_MORE\]/g, '\n[READ_MORE]\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/?ul[^>]*>/gi, '')
      .replace(/<li>([\s\S]*?)<\/li>/gi, '• $1\n');
    return decodeEntities(withNewlines).replace(/\n{3,}/g, '\n\n').trim();
  }

  window.editPost = (id) => {
    const post = allPosts.find(p => p.id === id);
    if (!post) return;

    const tzOffset = (new Date()).getTimezoneOffset() * 60000;
    const localISOTime = (new Date((post.timestamp || Date.now()) - tzOffset)).toISOString().slice(0, 16);

    if (typeof Swal !== 'undefined') {
      Swal.fire({
        title: 'Επεξεργασία Ανάρτησης',
        html: `
          <div style="display:flex; gap:10px; margin-bottom: 10px;">
            <div style="flex:1; text-align: left;">
              <div style="font-size: 13px; font-weight: bold; margin-bottom: 5px;">Όνομα Αποστολέα:</div>
              <input id="edit-author" class="swal2-input" style="width: 100%; margin: 0; box-sizing: border-box;">
            </div>
            <div style="flex:1; text-align: left;">
              <div style="font-size: 13px; font-weight: bold; margin-bottom: 5px;">Ημερομηνία/Ώρα:</div>
              <input type="datetime-local" id="edit-date" class="swal2-input" style="width: 100%; margin: 0; box-sizing: border-box;">
            </div>
          </div>

          <div style="text-align: left; font-size: 13px; font-weight: bold; margin-bottom: 5px;">Τίτλος:</div>
          <input id="edit-title" class="swal2-input" style="width: 100%; margin: 0 0 15px 0; max-width: 100%; box-sizing: border-box;">

          <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 5px; flex-wrap: wrap; gap: 5px;">
            <div style="font-size: 13px; font-weight: bold;">Κείμενο:</div>
            <div style="display: flex; gap: 5px;">
              <button type="button" onclick="window.smartCleanText()" style="background: #9b59b6; color: white; border: none; padding: 5px 10px; border-radius: 5px; font-size: 11px; cursor: pointer;" title="Καθαρίζει διπλά κενά & λάθη στίξης">
                ✨ Έξυπνος Καθαρισμός
              </button>
              <button type="button" onclick="window.insertReadMore()" style="background: #1e6cff; color: white; border: none; padding: 5px 10px; border-radius: 5px; font-size: 11px; cursor: pointer;">
                ✂️ "Διαβάστε περισσότερα"
              </button>
            </div>
          </div>

          <textarea id="edit-content" class="swal2-textarea" style="width: 100%; max-width: 100%; height: 200px; margin: 0 0 10px 0; box-sizing: border-box;"></textarea>

          <div style="text-align: left; font-size: 13px; font-weight: bold; margin-bottom: 5px; color: #8e44ad;">🔒 Εσωτερική Σημείωση (Μόνο για Admin):</div>
          <input id="edit-admin-note" class="swal2-input" placeholder="π.χ. Λείπει η άδεια για τη φωτογραφία..." style="width: 100%; margin: 0; max-width: 100%; box-sizing: border-box; background: #f9f0ff; border-color: #8e44ad;">
        `,
        showCancelButton: true,
        confirmButtonText: 'Αποθήκευση 💾',
        cancelButtonText: 'Ακύρωση',
        confirmButtonColor: '#2ecc71',
        target: document.body,
        width: '650px',
        didOpen: () => {
          document.getElementById('edit-author').value = decodeEntities(post.author || '');
          document.getElementById('edit-date').value = localISOTime;
          document.getElementById('edit-title').value = decodeEntities(post.title || '');
          document.getElementById('edit-content').value = htmlToEditableText(post.content || '');
          document.getElementById('edit-admin-note').value = decodeEntities(post.adminNote || '');
        },
        preConfirm: () => {
          const newTitle = document.getElementById('edit-title').value.trim();
          const newContent = document.getElementById('edit-content').value.trim();
          if (!newTitle || !newContent) {
            Swal.showValidationMessage('Ο Τίτλος και το Κείμενο είναι υποχρεωτικά!');
            return false;
          }
          const newDate = new Date(document.getElementById('edit-date').value).getTime();
          return {
            author: escapePlain(document.getElementById('edit-author').value.trim() || 'Ανώνυμος'),
            title: escapePlain(newTitle),
            content: encodeEditedContent(newContent),
            adminNote: escapePlain(document.getElementById('edit-admin-note').value.trim()),
            timestamp: newDate || post.timestamp
          };
        }
      }).then(res => {
        if (res.isConfirmed) {
          db.ref('parent_posts/' + id).update(res.value).then(() => {
            Swal.fire({ icon: 'success', title: 'Ενημερώθηκε!', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000, target: document.body });
          });
        }
      });
    } else {
      const newTitle = prompt('Νέος Τίτλος:', decodeEntities(post.title || ''));
      if (newTitle !== null) {
        const newContent = prompt('Νέο Κείμενο:', htmlToEditableText(post.content || ''));
        if (newContent !== null) {
          db.ref('parent_posts/' + id).update({
            title: escapePlain(newTitle.trim()),
            content: encodeEditedContent(newContent.trim())
          }).then(() => alert('Ενημερώθηκε επιτυχώς!'));
        }
      }
    }
  };

window.openLightbox = (idOrUrl) => {
    const post = allPosts.find(p => p.id === idOrUrl);
    const url = post ? post.imageUrl : idOrUrl;
    if (!url || !/^https?:\/\//i.test(url)) return;
    document.getElementById('lightbox-img').src = url;
    document.getElementById('lightbox').style.display = 'flex';
  };
  window.closeLightbox = () => {
    document.getElementById('lightbox').style.display = 'none';
    document.getElementById('lightbox-img').removeAttribute('src');
  };

  const CLOUD_NAME = "h5dkbv63";
  const UPLOAD_PRESET = "anartisis";

  let isUploadingBlur = false;
  let blurCanvas, blurCtx, backupCanvas, backupCtx;
  let isDrawingBlur = false;
  let startX = 0, startY = 0, currentRect = null;
  let cachedCanvasRect = null, blurDrawRaf = null;
  let currentPostIdBlur = null;
  let _ctxFilterSupported = null;

  function supportsCanvasFilter() {
    if (_ctxFilterSupported !== null) return _ctxFilterSupported;
    try {
      const tc = document.createElement('canvas');
      tc.width = tc.height = 4;
      const tctx = tc.getContext('2d');
      if (typeof tctx.filter !== 'string') return (_ctxFilterSupported = false);
      tctx.fillStyle = '#000';
      tctx.fillRect(0, 0, 2, 4);
      tctx.filter = 'blur(2px)';
      tctx.drawImage(tc, 0, 0);
      _ctxFilterSupported = tctx.getImageData(3, 2, 1, 1).data[3] > 0;
    } catch (e) {
      _ctxFilterSupported = false;
    }
    return _ctxFilterSupported;
  }

  window.openBlurTool = (id, explicitUrl) => {
    const post = allPosts.find(p => p.id === id);
    const url = explicitUrl || post?.imageUrl;
    if (!url) return;
    currentPostIdBlur = id;

    let overlay = document.getElementById('blur-editor-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'blur-editor-overlay';
      Object.assign(overlay.style, {
        position: 'fixed', inset: '0', width: '100%', height: '100%',
        backgroundColor: 'rgba(0,0,0,0.95)', zIndex: '999999', display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
      });

      overlay.innerHTML = `
        <div style="padding: 15px; display: flex; gap: 15px; align-items: center; flex-wrap: wrap; justify-content: center; width: 100%; background: #222; box-sizing: border-box;">
          <span style="color:white; font-size: 15px; text-align:center;" id="blur-status-text">⏳ Φόρτωση εικόνας...</span>
          <button id="rotate-blur-btn" class="btn" style="padding: 10px 18px; font-size: 14px; cursor:pointer; border:none; border-radius:5px; background:#34495e; color:white; display:none;" onclick="window.rotateBlurImage()">🔄 Περιστροφή 90°</button>
          <button id="save-blur-btn" class="btn btn-success" style="padding: 10px 20px; font-size: 14px; cursor:pointer; border:none; border-radius:5px; background:#2ecc71; color:white; display:none;">💾 Αποθήκευση</button>
          <button id="cancel-blur-btn" class="btn btn-danger" style="padding: 10px 20px; font-size: 14px; cursor:pointer; border:none; border-radius:5px; background:#e74c3c; color:white;">❌ Ακύρωση</button>
        </div>
        <div id="canvas-container" style="position: relative; overflow: hidden; width: 100%; flex: 1; display: flex; justify-content: center; align-items: center; padding: 20px; box-sizing: border-box;"></div>
      `;
      document.body.appendChild(overlay);

      const canvasContainer = overlay.querySelector('#canvas-container');
      blurCanvas = document.createElement('canvas');
      backupCanvas = document.createElement('canvas');
      blurCanvas.style.cssText = 'max-width:100%;max-height:100%;object-fit:contain;cursor:crosshair;display:none;box-shadow:0 0 20px rgba(0,0,0,0.5);touch-action:none;';
      canvasContainer.appendChild(blurCanvas);

      blurCtx = blurCanvas.getContext('2d');
      backupCtx = backupCanvas.getContext('2d');

      blurCanvas.addEventListener('mousedown', handleDown);
      blurCanvas.addEventListener('mousemove', handleMove, { passive: true });
      window.addEventListener('mouseup', handleUp, { passive: true });

      blurCanvas.addEventListener('touchstart', (e) => { if (e.touches.length === 1) { e.preventDefault(); handleDown(e.touches[0]); } }, { passive: false });
      blurCanvas.addEventListener('touchmove', (e) => { if (isDrawingBlur && e.touches.length === 1) { e.preventDefault(); handleMove(e.touches[0]); } }, { passive: false });
      window.addEventListener('touchend', handleUp, { passive: true });
      window.addEventListener('touchcancel', handleUp, { passive: true });

      overlay.querySelector('#cancel-blur-btn').onclick = closeBlurTool;
      overlay.querySelector('#save-blur-btn').onclick = savePostBlurredImage;
    } else {
      overlay.style.display = 'flex';
      document.getElementById('blur-status-text').innerText = "⏳ Φόρτωση εικόνας...";
    }

    const saveBtn = document.getElementById('save-blur-btn');
    const rotBtn = document.getElementById('rotate-blur-btn');
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = "💾 Αποθήκευση";
      saveBtn.style.display = 'none';
    }
    if (rotBtn) rotBtn.style.display = 'none';

    document.body.style.overflow = 'hidden';
    blurCanvas.style.display = 'none';

    const imgObj = new Image();
    imgObj.crossOrigin = "Anonymous";
    imgObj.onerror = () => { closeBlurTool(); alert("Σφάλμα φόρτωσης εικόνας. Ελέγξτε τη σύνδεσή σας."); };
    imgObj.onload = () => {
      blurCanvas.style.display = 'block';
      blurCanvas.width = backupCanvas.width = imgObj.width;
      blurCanvas.height = backupCanvas.height = imgObj.height;
      blurCtx.drawImage(imgObj, 0, 0);
      backupCtx.drawImage(imgObj, 0, 0);

      document.getElementById('blur-status-text').innerText = "👇 Κάνε κλικ & σύρε πάνω στα πρόσωπα για να τα θολώσεις.";
      if (saveBtn) saveBtn.style.display = 'inline-block';
      if (rotBtn) rotBtn.style.display = 'inline-block';
    };

    let fullUrl = url;
    if (fullUrl.includes('/upload/')) {
      fullUrl = fullUrl.replace(/\/upload\/(?:[^/]+\/)*(v\d+\/)/, '/upload/c_limit,w_1600,f_auto,q_auto/$1');
    }
    imgObj.src = fullUrl + (fullUrl.includes('?') ? '&' : '?') + 'nocache=' + Date.now();
  };

  function getMousePosCanvas(evt) {
    const rect = cachedCanvasRect || blurCanvas.getBoundingClientRect();
    const scaleX = blurCanvas.width / (rect.width || 1);
    const scaleY = blurCanvas.height / (rect.height || 1);
    return { x: (evt.clientX - rect.left) * scaleX, y: (evt.clientY - rect.top) * scaleY };
  }

  function handleDown(e) {
    if (isUploadingBlur || !blurCanvas) return;
    cachedCanvasRect = blurCanvas.getBoundingClientRect();
    isDrawingBlur = true;
    const pos = getMousePosCanvas(e);
    startX = pos.x; startY = pos.y; currentRect = null;
  }

  function handleMove(e) {
    if (!isDrawingBlur || isUploadingBlur || !blurCtx) return;
    const pos = getMousePosCanvas(e);
    currentRect = { x: startX, y: startY, w: pos.x - startX, h: pos.y - startY };
    if (blurDrawRaf) return;
    blurDrawRaf = window.requestAnimationFrame(() => {
      blurDrawRaf = null;
      if (!isDrawingBlur || !currentRect || !blurCtx) return;
      blurCtx.clearRect(0, 0, blurCanvas.width, blurCanvas.height);
      blurCtx.drawImage(backupCanvas, 0, 0);

      const cx = currentRect.x + currentRect.w / 2;
      const cy = currentRect.y + currentRect.h / 2;
      const rx = Math.max(0.1, Math.abs(currentRect.w / 2));
      const ry = Math.max(0.1, Math.abs(currentRect.h / 2));

      blurCtx.fillStyle = "rgba(255, 0, 0, 0.3)";
      blurCtx.strokeStyle = "red";
      blurCtx.lineWidth = Math.max(2, blurCanvas.width / 500);
      blurCtx.beginPath();
      blurCtx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
      blurCtx.fill();
      blurCtx.stroke();
    });
  }

  function handleUp() {
    if (!isDrawingBlur || isUploadingBlur || !blurCtx) return;
    isDrawingBlur = false;
    cachedCanvasRect = null;
    if (blurDrawRaf) { cancelAnimationFrame(blurDrawRaf); blurDrawRaf = null; }

    if (!currentRect || Math.abs(currentRect.w) < 10 || Math.abs(currentRect.h) < 10) {
      blurCtx.clearRect(0, 0, blurCanvas.width, blurCanvas.height);
      blurCtx.drawImage(backupCanvas, 0, 0);
      return;
    }

    const cx = currentRect.x + currentRect.w / 2;
    const cy = currentRect.y + currentRect.h / 2;
    const rx = Math.abs(currentRect.w / 2);
    const ry = Math.abs(currentRect.h / 2);

    blurCtx.clearRect(0, 0, blurCanvas.width, blurCanvas.height);
    blurCtx.drawImage(backupCanvas, 0, 0);
    blurCtx.save();
    blurCtx.beginPath();
    blurCtx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
    blurCtx.clip();

    if (supportsCanvasFilter()) {
      const blurAmount = Math.max(15, Math.round(blurCanvas.width / 50));
      blurCtx.filter = `blur(${blurAmount}px)`;
      blurCtx.drawImage(backupCanvas, 0, 0);
    } else {
      // Fallback θόλωσης 100% συμβατό με Safari / iPadOS
      const bx = Math.max(0, Math.floor(cx - rx - 8));
      const by = Math.max(0, Math.floor(cy - ry - 8));
      const bw = Math.min(blurCanvas.width - bx, Math.ceil(rx * 2 + 16));
      const bh = Math.min(blurCanvas.height - by, Math.ceil(ry * 2 + 16));
      if (bw > 0 && bh > 0) {
        const tiny = document.createElement('canvas');
        tiny.width = Math.max(2, Math.round(bw / 22));
        tiny.height = Math.max(2, Math.round(bh / 22));
        const tCtx = tiny.getContext('2d');
        tCtx.imageSmoothingEnabled = true;
        tCtx.drawImage(backupCanvas, bx, by, bw, bh, 0, 0, tiny.width, tiny.height);
        blurCtx.imageSmoothingEnabled = true;
        blurCtx.drawImage(tiny, 0, 0, tiny.width, tiny.height, bx, by, bw, bh);
        tiny.width = tiny.height = 0;
      }
    }
    blurCtx.restore();

    backupCtx.clearRect(0, 0, backupCanvas.width, backupCanvas.height);
    backupCtx.drawImage(blurCanvas, 0, 0);
  }

  window.rotateBlurImage = () => {
    if (!blurCanvas || isUploadingBlur || !blurCtx || !backupCtx) return;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = blurCanvas.width;
    tempCanvas.height = blurCanvas.height;
    tempCanvas.getContext('2d').drawImage(blurCanvas, 0, 0);

    const newWidth = blurCanvas.height;
    const newHeight = blurCanvas.width;

    blurCanvas.width = backupCanvas.width = newWidth;
    blurCanvas.height = backupCanvas.height = newHeight;

    blurCtx.save();
    blurCtx.translate(newWidth / 2, newHeight / 2);
    blurCtx.rotate((90 * Math.PI) / 180);
    blurCtx.drawImage(tempCanvas, -tempCanvas.width / 2, -tempCanvas.height / 2);
    blurCtx.restore();
    tempCanvas.width = tempCanvas.height = 0;

    backupCtx.clearRect(0, 0, newWidth, newHeight);
    backupCtx.drawImage(blurCanvas, 0, 0);
  };

  window.closeBlurTool = () => {
    if (isUploadingBlur) {
      if (typeof Swal !== 'undefined') Swal.fire({ toast: true, position: 'top-end', title: 'Γίνεται μεταφόρτωση...', icon: 'warning', showConfirmButton: false, timer: 1500, target: document.body });
      else alert('Περιμένετε να ολοκληρωθεί το ανέβασμα...');
      return;
    }
    const overlay = document.getElementById('blur-editor-overlay');
    if (overlay) overlay.style.display = 'none';
    if (blurCanvas) blurCanvas.width = blurCanvas.height = 0;
    if (backupCanvas) backupCanvas.width = backupCanvas.height = 0;
    document.body.style.overflow = '';
  };

  window.savePostBlurredImage = () => {
    if (!blurCanvas || !currentPostIdBlur || isUploadingBlur) return;
    isUploadingBlur = true;

    const btn = document.getElementById('save-blur-btn');
    if (btn) { btn.innerHTML = "⏳ Ανέβασμα..."; btn.disabled = true; }
    document.getElementById('blur-status-text').innerText = "Ανεβαίνει η ασφαλής εικόνα...";

    if (typeof Swal !== 'undefined') Swal.fire({ toast: true, position: 'top-end', title: 'Η εικόνα μεταφορτώνεται...', icon: 'info', showConfirmButton: false, timer: 2000, target: document.body });

    blurCanvas.toBlob((blob) => {
      if (!blob) {
        isUploadingBlur = false;
        if (btn) { btn.innerHTML = "💾 Αποθήκευση"; btn.disabled = false; }
        return;
      }
      const formData = new FormData();
      formData.append("file", blob, "blurred_post.jpg");
      formData.append("upload_preset", UPLOAD_PRESET);

      fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: "POST", body: formData })
        .then(res => res.json())
        .then(data => {
          if (data.secure_url) {
            const optimizedUrl = data.secure_url.replace('/upload/', '/upload/c_limit,w_1600,f_auto,q_auto/');
            return db.ref('parent_posts/' + currentPostIdBlur).update({ imageUrl: optimizedUrl }).then(() => {
              isUploadingBlur = false;
              if (btn) { btn.innerHTML = "💾 Αποθήκευση"; btn.disabled = false; }
              closeBlurTool();
              if (typeof Swal !== 'undefined') Swal.fire({ icon: 'success', title: 'Επιτυχία!', text: 'Η εικόνα αντικαταστάθηκε.', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000, target: document.body });
            });
          }
          throw new Error("Cloudinary Error");
        })
        .catch(() => {
          isUploadingBlur = false;
          if (btn) { btn.innerHTML = "💾 Αποθήκευση"; btn.disabled = false; }
          document.getElementById('blur-status-text').innerText = "Αποτυχία. Δοκιμάστε ξανά.";
          if (typeof Swal !== 'undefined') Swal.fire({ title: 'Σφάλμα', text: 'Αποτυχία ανεβάσματος. Δοκίμασε ξανά.', icon: 'error', target: document.body });
          else alert("Αποτυχία ανεβάσματος. Δοκίμασε ξανά.");
        });
    }, 'image/jpeg', 0.85);
  };

window.removePostVideo = (id) => {
    if (typeof Swal !== 'undefined') {
      Swal.fire({
        title: 'Αφαίρεση Βίντεο;', text: 'Το κείμενο θα παραμείνει.', icon: 'warning',
        showCancelButton: true, confirmButtonColor: '#e74c3c', confirmButtonText: 'Ναι, διαγραφή', cancelButtonText: 'Ακύρωση', target: document.body
      }).then((result) => {
        if (result.isConfirmed) db.ref('parent_posts/' + id).update({ youtubeUrl: null });
      });
    } else if (confirm('Αφαίρεση Βίντεο;')) {
      db.ref('parent_posts/' + id).update({ youtubeUrl: null });
    }
  };

  window.removePostImage = (id) => {
    if (typeof Swal !== 'undefined') {
      Swal.fire({
        title: 'Αφαίρεση Εικόνας;',
        text: 'Το κείμενο της ανάρτησης θα παραμείνει.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#e74c3c',
        confirmButtonText: 'Ναι, διαγραφή',
        cancelButtonText: 'Ακύρωση',
        target: document.body
      }).then((result) => {
        if (result.isConfirmed) {
          db.ref('parent_posts/' + id).update({ imageUrl: null }).then(() => {
            Swal.fire({ icon: 'success', title: 'Διαγράφηκε', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000, target: document.body });
          }).catch(() => {
            Swal.fire({ title: 'Σφάλμα', text: 'Υπήρξε πρόβλημα κατά τη διαγραφή.', icon: 'error', target: document.body });
          });
        }
      });
    } else if (confirm('Αφαίρεση Εικόνας;')) {
      db.ref('parent_posts/' + id).update({ imageUrl: null });
    }
  };


  window.toggleDarkMode = () => {
    let styleTag = document.getElementById('dark-theme-css');
    if (styleTag) { 
      styleTag.remove(); 
    } else {
      styleTag = document.createElement('style');
      styleTag.id = 'dark-theme-css';
      styleTag.innerHTML = `
        body, #admin-panel, .tab-content { background-color: #121212 !important; color: #e0e0e0 !important; }
        .post-card-admin { background-color: #1e1e1e !important; box-shadow: 0 4px 10px rgba(0,0,0,0.5) !important; border-top: 1px solid #333 !important; border-right: 1px solid #333 !important; border-bottom: 1px solid #333 !important; }
        .post-card-admin h3, .header h2, .toolbar label { color: #fff !important; }
        .caption-box { background-color: #2a2a2a !important; color: #ccc !important; border: 1px solid #444 !important; }
        .swal2-popup { background: #1e1e1e !important; color: #fff !important; }
        .swal2-input, .swal2-textarea { background: #333 !important; color: #fff !important; border-color: #555 !important; }
        .header { background: #1a1a1a !important; border-bottom: 1px solid #333 !important; }
        div[style*="background: white"] { background: #1e1e1e !important; color: #fff !important; border: 1px solid #333 !important; }
        div[style*="background: white"] h3 { color: #aaa !important; }
        div[style*="background: white"] h1 { color: #fff !important; }
        .tab-btn { background: #222 !important; color: #888 !important; border-color: #444 !important; }
        .tab-btn.active { background: #333 !important; color: #fff !important; border-bottom: 3px solid #3498db !important; }
      `;
      document.head.appendChild(styleTag);
    }
  };


 window.insertReadMore = () => {
    const textarea = document.getElementById('edit-content');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
   const text = textarea.value;
    const insertTxt = "\n[READ_MORE]\n";
    textarea.value = text.substring(0, start) + insertTxt + text.substring(end);
    textarea.selectionStart = textarea.selectionEnd = start + insertTxt.length;
    textarea.focus();
  };

  window.smartCleanText = () => {
    let textarea = document.getElementById('edit-content');
    if(!textarea) return;
    let text = textarea.value;
    
    text = text.replace(/ {2,}/g, ' ');
 
    text = text.replace(/ \./g, '.').replace(/ ,/g, ',').replace(/ !/g, '!').replace(/ ;/g, ';');

  text = text.replace(/([,;!?])([^\s\d\n<>\/a-zA-Z\-_=&])/g, '$1 $2');

    text = text.replace(/(\.)([^\s\d\n.<>\/a-zA-Z\-_=&])/g, '$1 $2');

    text = text.replace(/\n{3,}/g, '\n\n');
    
    textarea.value = text.trim();
    if (typeof Swal !== 'undefined') Swal.fire({toast: true, position: 'top-end', title: 'Το κείμενο συμμαζεύτηκε! ✨', icon: 'success', showConfirmButton: false, timer: 2000, target: document.body});
  };


window.printSinglePost = (id) => {
    const post = allPosts.find(p => p.id === id);
    if (!post) return;
    const dateStr = post.timestamp ? new Date(post.timestamp).toLocaleString('el-GR') : '—';
    const hasValidImg = post.imageUrl && /^https?:\/\//i.test(post.imageUrl);
    const safeYt = getSafeYouTubeUrl(post.youtubeUrl);

    let img = hasValidImg
      ? `<div style="text-align:center; margin-bottom:20px;"><img src="${escapePlain(post.imageUrl)}" onload="setTimeout(function(){window.focus();window.print();},150)" onerror="setTimeout(function(){window.focus();window.print();},150)" style="max-width:100%; max-height:400px; border-radius:8px;"></div>`
      : '';
    if (safeYt && !hasValidImg) {
      img = `<div style="text-align:center; margin-bottom:20px; font-weight:bold; color:#e74c3c; border: 2px dashed #e74c3c; padding: 10px;">Συνημμένο Βίντεο YouTube:<br><a href="${escapePlain(safeYt)}">${escapePlain(safeYt)}</a></div>`;
    }
    const cleanContent = sanitizePostHTML(post.content || '').replace(/\[READ_MORE\]/g, '<hr style="border:0; border-top: 1px dashed #ccc; margin: 20px 0;">');

    const printWin = window.open('', '_blank');
    if (!printWin) {
      if (typeof Swal !== 'undefined') Swal.fire({ title: 'Σφάλμα', text: 'Τα αναδυόμενα παράθυρα (pop-ups) είναι μπλοκαρισμένα. Παρακαλώ επιτρέψτε τα στον browser σας.', icon: 'error', target: document.body });
      else alert('Τα pop-ups είναι μπλοκαρισμένα.');
      return;
    }
    printWin.document.write(`
      <html>
        <head>
          <title>Εκτύπωση: ${escapePlain(post.title || 'Χωρίς Τίτλο')}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #222; line-height: 1.6; max-width: 800px; margin: auto; }
            h1 { color: #2c3e50; margin-bottom: 5px; font-size: 24px; }
            .meta { font-size: 14px; color: #555; margin-bottom: 30px; border-bottom: 2px solid #eee; padding-bottom: 10px; }
          </style>
        </head>
        <body>
          <h1>${escapePlain(post.title || 'Χωρίς Τίτλο')}</h1>
          <div class="meta">Αποστολέας: <strong>${escapePlain(post.author || 'Ανώνυμος')}</strong> | Ημερομηνία: ${dateStr}</div>
          ${img}
          <div style="font-size: 16px;">${cleanContent}</div>
        </body>
      </html>
    `);
    printWin.document.close();
    if (!hasValidImg) {
      setTimeout(() => { printWin.focus(); printWin.print(); }, 400);
    }
  };

  window.downloadImg = (idOrUrl, maybeId) => {
    const post = maybeId ? allPosts.find(p => p.id === maybeId) : allPosts.find(p => p.id === idOrUrl);
    const url = maybeId ? idOrUrl : (post?.imageUrl || idOrUrl);
    const fileId = maybeId || post?.id || 'post';
    if (!url || !/^https?:\/\//i.test(url)) return;

    fetch(url)
      .then(res => res.blob())
      .then(blob => {
        const ext = (blob.type.split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '');
        const objUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objUrl;
        link.download = 'Image_' + fileId + '.' + ext;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => window.URL.revokeObjectURL(objUrl), 2000);
      })
      .catch(() => {
        if (typeof Swal !== 'undefined') {
          Swal.fire({ title: 'Αποτυχία Λήψης', html: `Το δίκτυο εμπόδισε την αυτόματη λήψη. <a href="${escapePlain(url)}" target="_blank" rel="noopener noreferrer">Πατήστε εδώ</a> για προβολή.`, icon: 'warning', target: document.body });
        } else {
          prompt("Αντιγράψτε το URL για να δείτε την εικόνα:", url);
        }
      });
  };

  const _decArea = document.createElement('textarea');
  function decodeEntities(str) {
    if (!str || !String(str).includes('&')) return String(str || '');
    _decArea.innerHTML = str;
    return _decArea.value;
  }

  function escapePlain(str) {
    if (!str) return "";
    const decoded = decodeEntities(String(str));
    return decoded.replace(/[&<>'"]/g, tag => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag]));
  }

  function encodeEditedContent(str) {
    if (!str) return "";
    let escaped = String(str).replace(/\u00A0/g, ' ').replace(/[&<>'"]/g, tag => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag]));
    escaped = escaped
      .replace(/&lt;(\/?)(b|i|u|strong|em|li)\s*&gt;/gi, '<$1$2>')
      .replace(/&lt;br\s*\/?&gt;/gi, '<br>')
      .replace(/^•\s*(.+)$/gm, '<li>$1</li>')
      .replace(/\r?\n/g, '<br>')
      .replace(/<\/li>\s*<br>\s*<li>/gi, '</li><li>')
      .replace(/(?:<br>\s*)*(\[READ_MORE\])(?:\s*<br>)*/g, '$1');
    return escaped;
  }

  function sanitizePostHTML(rawHtml) {
    if (!rawHtml) return "";
    const tpl = document.createElement('template');
    tpl.innerHTML = String(rawHtml);
    const walk = (parent, inLi = false) => {
      let out = "";
      parent.childNodes.forEach(node => {
        if (node.nodeType === 3) {
          out += escapePlain(node.nodeValue).replace(/\r?\n/g, inLi ? ' ' : '<br>');
          return;
        }
        if (node.nodeType !== 1) return;
        const tag = node.tagName.toUpperCase();
        if (tag === 'SCRIPT' || tag === 'STYLE') return;
        if (tag === 'BR') { out += inLi ? ' ' : '<br>'; return; }
        if (['B', 'STRONG', 'I', 'EM', 'U'].includes(tag)) {
          const inner = walk(node, inLi);
          const cleanTag = tag === 'STRONG' ? 'b' : (tag === 'EM' ? 'i' : tag.toLowerCase());
          if (inner.trim()) out += `<${cleanTag}>${inner}</${cleanTag}>`;
          return;
        }
        if (tag === 'LI') {
          const inner = walk(node, true).trim();
          if (inner) out += `<li>${inner}</li>`;
          return;
        }
        out += walk(node, inLi);
      });
      return out;
    };
    let clean = walk(tpl.content, false);
    if (clean.includes('<li>')) {
      clean = clean
        .replace(/(<li>[\s\S]*?<\/li>)/gi, '<ul style="margin:6px 0 6px 22px;padding:0;">$1</ul>')
        .replace(/<\/ul>\s*(?:<br>\s*)*<ul[^>]*>/gi, '');
    }
    return clean;
  }

  initApp();
})();
