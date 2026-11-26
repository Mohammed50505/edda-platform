function navigate(screen, param = null) {
  currentScreen = screen;
  if (screen === 'tool-details') selectedToolId = param;
  if (screen === 'demo-payment' || screen === 'owner-request-detail') selectedBookingId = param;
  if (screen === 'admin-messages') selectedAdminMsgId = param;
  render();
  window.scrollTo(0, 0);
}

function logout() {
  authToken = '';
  localStorage.removeItem('edda_token');
  currentUser = null;
  isAdmin = false;
  globalAlert = { type: 'success', text: 'تم تسجيل الخروج بنجاح.' };
  navigate('login');
}

function showInlineError(msg) {
  const box = document.getElementById('inline-msg');
  if (box) box.innerHTML = `<div class="alert alert-error">${msg}</div>`;
}

async function handleRegister(e) {
  e.preventDefault();
  try {
    const res = await apiRequest('/api/register', 'POST', {
      name: document.getElementById('reg-name').value,
      email: document.getElementById('reg-email').value,
      phone: document.getElementById('reg-phone').value,
      password: document.getElementById('reg-pass').value,
      accountType: document.getElementById('reg-type').value
    });
    authToken = res.token;
    localStorage.setItem('edda_token', authToken);
    currentUser = res.user;
    isAdmin = false;
    globalAlert = { type: 'success', text: `تم إنشاء الحساب وتأكيد الدخول! أهلاً بك يا ${currentUser.name}.` };
    navigate(currentUser.accountType === 'مالك' ? 'owner-dashboard' : 'renter-search');
  } catch (err) {
    showInlineError(err.message);
  }
}

async function handleLogin(e) {
  e.preventDefault();
  try {
    const res = await apiRequest('/api/login', 'POST', {
      email: document.getElementById('log-email').value,
      password: document.getElementById('log-pass').value
    });
    authToken = res.token;
    localStorage.setItem('edda_token', authToken);
    currentUser = res.user;
    isAdmin = false;
    globalAlert = { type: 'success', text: `تم تأكيد الدخول بنجاح! مرحباً ${currentUser.name}.` };
    navigate(currentUser.accountType === 'مالك' ? 'owner-dashboard' : 'renter-search');
  } catch (err) {
    showInlineError(err.message);
  }
}

async function handleAdminLogin(e) {
  e.preventDefault();
  try {
    const res = await apiRequest('/api/admin/login', 'POST', {
      email: document.getElementById('adm-email').value,
      password: document.getElementById('adm-pass').value
    });
    authToken = res.token;
    localStorage.setItem('edda_token', authToken);
    isAdmin = true;
    currentUser = null;
    globalAlert = { type: 'success', text: 'تم تأكيد الدخول إلى لوحة الإدارة.' };
    navigate('admin-home');
  } catch (err) {
    showInlineError(err.message);
  }
}

async function handleAddTool(e) {
  e.preventDefault();
  const fileInput = document.getElementById('tool-photo');
  const sendTool = async (photoData) => {
    try {
      await apiRequest('/api/tools', 'POST', {
        name: document.getElementById('tool-name').value,
        category: document.getElementById('tool-cat').value,
        daily_price: Number(document.getElementById('tool-price').value),
        area: document.getElementById('tool-area').value,
        status: document.getElementById('tool-status').value,
        description: document.getElementById('tool-desc').value,
        photo: photoData || '🛠️'
      });
      globalAlert = { type: 'success', text: '✅ تأكيد النشر: تم حفظ العِدّة ونشرها بنجاح.' };
      navigate('owner-dashboard');
    } catch (err) {
      showInlineError(err.message);
    }
  };

  if (fileInput.files && fileInput.files[0]) {
    const reader = new FileReader();
    reader.onload = ev => sendTool(ev.target.result);
    reader.readAsDataURL(fileInput.files[0]);
  } else {
    sendTool('🛠️');
  }
}

function updateFilter(key, val) {
  searchFilters[key] = val;
  render();
}

function clearFilters() {
  searchFilters = { q: '', category: '', area: '' };
  render();
}

function calcDays(start, end) {
  if (!start || !end) return 1;
  const diff = (new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24);
  return diff >= 0 ? diff + 1 : 0;
}

function updatePriceBreakdown(dailyPrice, deposit) {
  const s = document.getElementById('book-start').value;
  const e = document.getElementById('book-end').value;
  const box = document.getElementById('price-breakdown');
  if (!s || !e) return;
  const days = calcDays(s, e);
  if (days <= 0) {
    box.innerHTML = `<span style="color:var(--danger); font-weight:700;">تاريخ النهاية يجب أن يكون بعد أو يساوي تاريخ البداية.</span>`;
    return;
  }
  const rent = days * dailyPrice;
  box.innerHTML = `
    <div>المدة: <b>${days} أيام</b> × ${dailyPrice} ج.م = <b>${rent} ج.م</b></div>
    <div>مبلغ التأمين المسترد: <b>${deposit} ج.م</b></div>
    <div style="color:var(--primary); font-size:16px; margin-top:4px;">الإجمالي: <b>${rent + deposit} ج.م</b></div>
  `;
}

async function submitBookingRequest(toolId) {
  try {
    await apiRequest('/api/bookings', 'POST', {
      tool_id: toolId,
      start_date: document.getElementById('book-start').value,
      end_date: document.getElementById('book-end').value
    });
    globalAlert = { type: 'success', text: 'تم إرسال طلب الحجز بنجاح.' };
    navigate('renter-bookings');
  } catch (err) {
    showInlineError(err.message);
  }
}

async function bookingAction(bookingId, action) {
  try {
    await apiRequest(`/api/bookings/${bookingId}/action`, 'POST', { action });
    globalAlert = { type: 'success', text: 'تم تحديث حالة الحجز بنجاح.' };
    render();
  } catch (err) {
    globalAlert = { type: 'error', text: err.message };
    render();
  }
}

async function acceptBookingWithLocation(bookingId) {
  try {
    await apiRequest(`/api/bookings/${bookingId}/action`, 'POST', {
      action: 'accept',
      pickup_location: document.getElementById('pickup-loc').value,
      pickup_time: document.getElementById('pickup-time').value
    });
    globalAlert = { type: 'success', text: 'تم قبول الطلب وتحديد نقطة وموعد التسليم بنجاح.' };
    render();
  } catch (err) {
    globalAlert = { type: 'error', text: err.message };
    render();
  }
}

async function submitRenterReturn(bookingId) {
  const noteInput = document.getElementById(`return-note-${bookingId}`);
  try {
    await apiRequest(`/api/bookings/${bookingId}/action`, 'POST', {
      action: 'return',
      return_note: noteInput ? noteInput.value : ''
    });
    globalAlert = { type: 'success', text: 'تم تأكيد إرجاع العِدّة وإرسال التفاصيل للمالك.' };
    render();
  } catch (err) {
    globalAlert = { type: 'error', text: err.message };
    render();
  }
}

async function simulatePayment(bookingId, isSuccess) {
  if (!isSuccess) {
    document.getElementById('payment-feedback').innerHTML = `
      <div class="alert alert-error">❌ تعذر إتمام عملية الدفع. يمكنك إعادة المحاولة مرة أخرى.</div>
    `;
    return;
  }
  try {
    await apiRequest(`/api/bookings/${bookingId}/action`, 'POST', { action: 'pay_success' });
    globalAlert = { type: 'success', text: '✅ تم تأكيد الدفع بنجاح! يمكنك الآن التوجه لنقطة التسليم لاستلام العِدّة.' };
    navigate('renter-bookings');
  } catch (err) {
    document.getElementById('payment-feedback').innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

async function sendMessageToAdmin(e) {
  e.preventDefault();
  try {
    await apiRequest('/api/messages', 'POST', { text: document.getElementById('admin-msg-text').value });
    globalAlert = { type: 'success', text: '✅ تم إرسال رسالتك إلى الإدارة وحفظها.' };
    render();
  } catch (err) {
    globalAlert = { type: 'error', text: err.message };
    render();
  }
}