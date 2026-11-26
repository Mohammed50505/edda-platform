function renderAlert() {
  if (!globalAlert) return '';
  const html = `<div class="alert alert-${globalAlert.type}">${globalAlert.text}</div>`;
  globalAlert = null;
  return html;
}

function getStatusBadge(status) {
  const map = {
    'بانتظار الموافقة': 'badge-pending',
    'مقبول': 'badge-accepted',
    'مرفوض': 'badge-rejected',
    'مكتمل': 'badge-completed'
  };
  return `<span class="badge ${map[status] || 'badge-neutral'}">${status}</span>`;
}

function renderNav(pendingCount = 0) {
  const nav = document.getElementById('nav-links');

  if (isAdmin) {
    nav.innerHTML = `
      <button class="nav-btn ${currentScreen === 'admin-home' ? 'active' : ''}" onclick="navigate('admin-home')">لوحة الإدارة</button>
      <button class="nav-btn ${currentScreen === 'admin-messages' ? 'active' : ''}" onclick="navigate('admin-messages')">رسائل المستخدمين</button>
      <button class="nav-btn ${currentScreen === 'admin-review' ? 'active' : ''}" onclick="navigate('admin-review')">مراجعة الحسابات والمحتوى</button>
      <button class="nav-btn danger" onclick="logout()">تسجيل خروج</button>
    `;
    return;
  }

  if (!currentUser) {
    nav.innerHTML = `
      <button class="nav-btn ${currentScreen === 'login' ? 'active' : ''}" onclick="navigate('login')">تسجيل الدخول</button>
      <button class="nav-btn outline ${currentScreen === 'register' ? 'active' : ''}" onclick="navigate('register')">إنشاء حساب</button>
      <button class="nav-btn ${currentScreen === 'admin-login' ? 'active' : ''}" onclick="navigate('admin-login')">دخول الإدارة</button>
    `;
    return;
  }

  if (currentUser.accountType === 'مستأجر') {
    nav.innerHTML = `
      <span class="subtitle" style="margin:0 0 0 8px;">مرحباً، <b>${currentUser.name}</b> (مستأجر)</span>
      <button class="nav-btn ${currentScreen === 'renter-search' ? 'active' : ''}" onclick="navigate('renter-search')">البحث عن عِدّة</button>
      <button class="nav-btn ${currentScreen === 'renter-bookings' ? 'active' : ''}" onclick="navigate('renter-bookings')">طلباتي</button>
      <button class="nav-btn ${currentScreen === 'contact-admin' ? 'active' : ''}" onclick="navigate('contact-admin')">رسالة للإدارة</button>
      <button class="nav-btn danger" onclick="logout()">خروج</button>
    `;
  } else {
    nav.innerHTML = `
      <span class="subtitle" style="margin:0 0 0 8px;">مرحباً، <b>${currentUser.name}</b> (مالك)</span>
      <button class="nav-btn ${currentScreen === 'owner-dashboard' ? 'active' : ''}" onclick="navigate('owner-dashboard')">
        لوحة المالك ${pendingCount > 0 ? `<span class="badge badge-pending">${pendingCount}</span>` : ''}
      </button>
      <button class="nav-btn ${currentScreen === 'add-tool' ? 'active' : ''}" onclick="navigate('add-tool')">+ نشر عِدّة</button>
      <button class="nav-btn ${currentScreen === 'contact-admin' ? 'active' : ''}" onclick="navigate('contact-admin')">رسالة للإدارة</button>
      <button class="nav-btn danger" onclick="logout()">خروج</button>
    `;
  }
}

async function render() {
  renderNav();
  const app = document.getElementById('app');
  const alertHtml = renderAlert();

  try {
    // 1. Register
    if (currentScreen === 'register') {
      app.innerHTML = `
        <div class="card auth-box">
          <h2>إنشاء حساب جديد في عِدّة</h2>
          <p class="subtitle">اختر نوع الحساب للمتابعة كمستأجر أو مالك معدات</p>
          ${alertHtml}
          <div id="inline-msg"></div>
          <form onsubmit="handleRegister(event)">
            <div class="form-group"><label>الاسم بالكامل</label><input type="text" id="reg-name" required placeholder="مثال: محمد الشاذلي" /></div>
            <div class="form-group"><label>البريد الإلكتروني</label><input type="email" id="reg-email" required placeholder="name@example.com" /></div>
            <div class="form-group"><label>رقم الهاتف (11 رقم)</label><input type="tel" id="reg-phone" required placeholder="01012345678" /></div>
            <div class="form-group"><label>كلمة المرور (6 أحرف على الأقل)</label><input type="password" id="reg-pass" required placeholder="••••••" /></div>
            <div class="form-group">
              <label>نوع الحساب</label>
              <select id="reg-type" required>
                <option value="مستأجر">مستأجر (أبحث عن عِدّة لاستئجارها)</option>
                <option value="مالك">مالك (لدي عِدّة وأرغب في تأجيرها)</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary btn-block">إنشاء الحساب وتأكيد الدخول</button>
          </form>
          <p class="subtitle" style="margin-top:14px; text-align:center;">
            لديك حساب بالفعل؟ <a href="#" onclick="navigate('login'); return false;" style="color:var(--primary); font-weight:700;">تسجيل الدخول</a>
          </p>
        </div>
      `;
      return;
    }

    // 2. Login
    if (currentScreen === 'login' || (currentScreen === 'home' && !currentUser && !isAdmin)) {
      app.innerHTML = `
        <div class="card auth-box">
          <h2>تسجيل الدخول</h2>
          <p class="subtitle">أدخل البريد الإلكتروني وكلمة المرور للوصول لحسابك</p>
          ${alertHtml}
          <div id="inline-msg"></div>
          <form onsubmit="handleLogin(event)">
            <div class="form-group"><label>البريد الإلكتروني</label><input type="email" id="log-email" required placeholder="name@example.com" /></div>
            <div class="form-group"><label>كلمة المرور</label><input type="password" id="log-pass" required placeholder="••••••" /></div>
            <button type="submit" class="btn btn-primary btn-block">دخول</button>
          </form>
          <p class="subtitle" style="margin-top:14px; text-align:center;">
            مستخدم جديد؟ <a href="#" onclick="navigate('register'); return false;" style="color:var(--primary); font-weight:700;">إنشاء حساب جديد</a>
          </p>
        </div>
      `;
      return;
    }

    // 3. Owner Dashboard
    if (currentScreen === 'owner-dashboard') {
      const [myTools, myBookings] = await Promise.all([
        apiRequest(`/api/tools?owner_id=${currentUser.id}`),
        apiRequest('/api/bookings?role=owner')
      ]);
      const newRequestsCount = myBookings.filter(b => b.status === 'بانتظار الموافقة').length;
      renderNav(newRequestsCount);

      app.innerHTML = `
        ${alertHtml}
        <div class="meta-row" style="margin-bottom:16px;">
          <div>
            <h1>لوحة تحكم المالك</h1>
            <p class="subtitle" style="margin:0;">إدارة العدد المنشورة وطلبات الحجز الواردة</p>
          </div>
          <button class="btn btn-primary" onclick="navigate('add-tool')">+ نشر عِدّة جديدة</button>
        </div>

        ${newRequestsCount > 0 ? `
          <div class="alert alert-warning">
            🔔 <b>إشعار بطلب حجز جديد:</b> لديك (${newRequestsCount}) طلب حجز بانتظار موافقتك.
          </div>
        ` : ''}

        <div class="card">
          <h3>طلبات الحجز الواردة (${myBookings.length})</h3>
          ${myBookings.length === 0 ? `<div class="state-box">لا توجد طلبات حجز واردة حتى الآن.</div>` : `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr><th>رقم الطلب</th><th>العِدّة</th><th>المستأجر</th><th>الفترة</th><th>الحالة</th><th>الإجراءات</th></tr>
                </thead>
                <tbody>
                  ${myBookings.map(b => `
                    <tr>
                      <td>#${b.id}</td>
                      <td><b>${b.tool_name}</b></td>
                      <td>${b.renter_name}<br><small class="subtitle">${b.renter_phone}</small></td>
                      <td>من ${b.start_date}<br>إلى ${b.end_date}</td>
                      <td>${getStatusBadge(b.status)}</td>
                      <td><button class="btn btn-outline" style="padding:6px 12px; font-size:13px;" onclick="navigate('owner-request-detail', ${b.id})">مراجعة التفاصيل</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="card">
          <h3>العدد الخاصة بي (${myTools.length})</h3>
          ${myTools.length === 0 ? `
            <div class="state-box">
              <p>لم تقم بنشر أي عِدّة بعد.</p>
              <button class="btn btn-primary" style="margin-top:12px;" onclick="navigate('add-tool')">نشر عِدّة الآن</button>
            </div>
          ` : `
            <div class="grid-tools">
              ${myTools.map(t => `
                <div class="tool-card">
                  <div class="tool-img">
                    ${t.photo && t.photo.startsWith('data:') ? `<img src="${t.photo}" alt="${t.name}">` : t.photo}
                    <span class="tool-price-tag">${t.daily_price} ج.م / يوم</span>
                  </div>
                  <div class="tool-body">
                    <div>
                      <h4>${t.name}</h4>
                      <div class="meta-row"><span>${t.category}</span><span>📍 ${t.area}</span></div>
                    </div>
                    <div class="meta-row" style="margin-top:12px;">
                      <span class="badge badge-accepted">الحالة: ${t.status}</span>
                      <span class="subtitle" style="margin:0;">رقم #${t.id}</span>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      `;
      return;
    }

    // 4. Add Tool
    if (currentScreen === 'add-tool') {
      app.innerHTML = `
        <div class="card auth-box" style="max-width:680px;">
          <h2>نشر عِدّة جديدة</h2>
          <p class="subtitle">أدخل بيانات العِدّة بدقة ليتمكن المستأجرون من العثور عليها</p>
          <div id="inline-msg"></div>
          <form onsubmit="handleAddTool(event)">
            <div class="form-group"><label>اسم العِدّة</label><input type="text" id="tool-name" required placeholder="مثال: مثقاب كهربائي هيلتي" /></div>
            <div class="grid-2">
              <div class="form-group">
                <label>الفئة</label>
                <select id="tool-cat" required>
                  <option value="عدد كهربائية">عدد كهربائية</option>
                  <option value="عدد يدوية">عدد يدوية</option>
                  <option value="سلالم وسقالات">سلالم وسقالات</option>
                  <option value="معدات حدائق">معدات حدائق</option>
                  <option value="أخرى">أخرى</option>
                </select>
              </div>
              <div class="form-group"><label>سعر اليوم (ج.م)</label><input type="number" id="tool-price" min="1" required placeholder="مثال: 100" /></div>
            </div>
            <div class="grid-2">
              <div class="form-group"><label>المنطقة ونقطة التسليم</label><input type="text" id="tool-area" required placeholder="مثال: سموحة - الإسكندرية" /></div>
              <div class="form-group">
                <label>الحالة</label>
                <select id="tool-status" required>
                  <option value="متاح">متاح</option>
                  <option value="جديد">جديد</option>
                  <option value="مستعمل بحالة ممتازة">مستعمل بحالة ممتازة</option>
                </select>
              </div>
            </div>
            <div class="form-group"><label>الوصف</label><textarea id="tool-desc" rows="3" required placeholder="اكتب مواصفات العِدّة وملحقاتها..."></textarea></div>
            <div class="form-group"><label>رفع صورة العِدّة</label><input type="file" id="tool-photo" accept="image/*" /></div>
            <div style="display:flex; gap:10px; margin-top:16px;">
              <button type="submit" class="btn btn-primary" style="flex:1;">تأكيد النشر</button>
              <button type="button" class="btn btn-gray" onclick="navigate('owner-dashboard')">إلغاء</button>
            </div>
          </form>
        </div>
      `;
      return;
    }

    // 8, 10, 11. Owner Request Review & Handover/Return
    if (currentScreen === 'owner-request-detail') {
      const bookings = await apiRequest('/api/bookings?role=owner');
      const b = bookings.find(item => item.id === selectedBookingId);
      if (!b) return navigate('owner-dashboard');
      const days = calcDays(b.start_date, b.end_date);
      const rentTotal = days * b.daily_price;

      app.innerHTML = `
        <div class="card auth-box" style="max-width:720px;">
          ${alertHtml}
          <div class="meta-row" style="margin-bottom:16px;">
            <h2>مراجعة طلب الحجز #${b.id}</h2>
            ${getStatusBadge(b.status)}
          </div>
          <div class="grid-2" style="background:#F9FBF9; padding:16px; border-radius:8px; margin-bottom:16px;">
            <div>
              <p><b>العِدّة:</b> ${b.tool_name}</p>
              <p><b>المستأجر:</b> ${b.renter_name}</p>
              <p><b>هاتف المستأجر:</b> ${b.renter_phone}</p>
            </div>
            <div>
              <p><b>تاريخ البداية:</b> ${b.start_date}</p>
              <p><b>تاريخ النهاية:</b> ${b.end_date} (${days} أيام)</p>
              <p><b>قيمة الإيجار:</b> ${rentTotal} ج.م</p>
              <p><b>مبلغ التأمين:</b> ${b.demo_deposit} ج.م</p>
            </div>
          </div>

          ${b.status === 'بانتظار الموافقة' ? `
            <div style="background:#F4F8F4; padding:14px; border-radius:8px; margin-bottom:14px; border:1px solid var(--success-bg);">
              <h4>تحديد نقطة وموعد التسليم والإرجاع</h4>
              <div class="grid-2" style="margin-top:8px;">
                <div class="form-group" style="margin:0;">
                  <label>مكان/نقطة التسليم والاستلام</label>
                  <input type="text" id="pickup-loc" value="${b.tool_area}" placeholder="مثال: سموحة - أمام نادي سموحة" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label>موعد التسليم المقترح</label>
                  <input type="text" id="pickup-time" placeholder="مثال: الساعة 5:00 مساءً يوم البداية" />
                </div>
              </div>
            </div>
            <div style="display:flex; gap:12px;">
              <button class="btn btn-success" style="flex:1;" onclick="acceptBookingWithLocation(${b.id})">قبول وتحديد نقطة التسليم</button>
              <button class="btn btn-danger" style="flex:1;" onclick="bookingAction(${b.id}, 'reject')">رفض</button>
            </div>
          ` : `
            <div style="background:#F7F9F7; padding:12px; border-radius:8px; margin-bottom:14px; font-size:14px;">
              <p><b>📍 نقطة التسليم والإرجاع:</b> ${b.pickup_location || b.tool_area}</p>
              <p><b>🕒 موعد التسليم:</b> ${b.pickup_time || 'بالتنسيق هاتفياً'}</p>
              ${b.return_note ? `<p><b>🔄 تفاصيل الإرجاع من المستأجر:</b> ${b.return_note}</p>` : ''}
            </div>
          `}

          ${b.status === 'مقبول' && !b.paid ? `<div class="alert alert-warning">في انتظار إتمام المستأجر لعملية الدفع.</div>` : ''}
          ${b.status === 'مقبول' && b.paid && !b.owner_handed_over ? `
            <div class="alert alert-success">✅ تم إتمام الدفع. يمكنك تسليم العِدّة في النقطة المحددة.</div>
            <button class="btn btn-primary btn-block" onclick="bookingAction(${b.id}, 'handover')">تأكيد التسليم للمستأجر</button>
          ` : ''}
          ${b.owner_handed_over && !b.renter_received ? `<div class="alert alert-warning">تم تأكيد التسليم من طرفك، في انتظار تأكيد الاستلام من المستأجر.</div>` : ''}
          ${b.renter_received && !b.renter_returned ? `<div class="alert alert-success">العِدّة بحوزة المستأجر خلال فترة الإيجار.</div>` : ''}
          ${b.renter_returned && b.status !== 'مكتمل' ? `
            <div class="alert alert-warning">قام المستأجر بإرجاع العِدّة. اضغط لتأكيد الاستلام واسترداد التأمين.</div>
            <button class="btn btn-primary btn-block" onclick="bookingAction(${b.id}, 'confirm_return')">استلام العدة بعد الإرجاع</button>
          ` : ''}
          ${b.status === 'مكتمل' ? `<div class="alert alert-success">🎉 تم استلام العِدّة بعد الإرجاع واسترداد التأمين (${b.demo_deposit} ج.م). الطلب مكتمل.</div>` : ''}

          <button class="btn btn-gray" style="margin-top:16px;" onclick="navigate('owner-dashboard')">← العودة للوحة المالك</button>
        </div>
      `;
      return;
    }

    // 5. Renter Home & Search
    if (currentScreen === 'renter-search' || (currentScreen === 'home' && currentUser && currentUser.accountType === 'مستأجر')) {
      const allTools = await apiRequest('/api/tools');
      const categories = [...new Set(allTools.map(t => t.category))];
      const areas = [...new Set(allTools.map(t => t.area))];

      const filtered = allTools.filter(t => {
        const matchQ = !searchFilters.q || t.name.includes(searchFilters.q) || t.description.includes(searchFilters.q);
        const matchC = !searchFilters.category || t.category === searchFilters.category;
        const matchA = !searchFilters.area || t.area === searchFilters.area;
        return matchQ && matchC && matchA;
      });

      app.innerHTML = `
        ${alertHtml}
        <div class="card">
          <h2>ابحث عن العِدّة المناسبة</h2>
          <p class="subtitle">استأجر العدد والأدوات من الأفراد في منطقتك بسهولة</p>
          <div class="grid-search">
            <input type="text" placeholder="ابحث باسم العِدّة..." value="${searchFilters.q}" oninput="updateFilter('q', this.value)" />
            <select onchange="updateFilter('category', this.value)">
              <option value="">كل الفئات</option>
              ${categories.map(c => `<option value="${c}" ${searchFilters.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
            <select onchange="updateFilter('area', this.value)">
              <option value="">كل المناطق</option>
              ${areas.map(a => `<option value="${a}" ${searchFilters.area === a ? 'selected' : ''}>${a}</option>`).join('')}
            </select>
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div class="state-box">
            <h3>لا توجد نتائج مطابقة</h3>
            <button class="btn btn-outline" style="margin-top:12px;" onclick="clearFilters()">عرض كل العدد</button>
          </div>
        ` : `
          <div class="grid-tools">
            ${filtered.map(t => `
              <div class="tool-card">
                <div class="tool-img">
                  ${t.photo && t.photo.startsWith('data:') ? `<img src="${t.photo}" alt="${t.name}">` : t.photo}
                  <span class="tool-price-tag">${t.daily_price} ج.م / يوم</span>
                </div>
                <div class="tool-body">
                  <div>
                    <h3>${t.name}</h3>
                    <div class="meta-row"><span class="badge badge-neutral">${t.category}</span><span>📍 ${t.area}</span></div>
                    <p class="subtitle">${t.description.slice(0, 75)}...</p>
                  </div>
                  <button class="btn btn-primary btn-block" onclick="navigate('tool-details', ${t.id})">عرض التفاصيل والحجز</button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      `;
      return;
    }

    // 6. Tool Details & Booking Period Selector
    if (currentScreen === 'tool-details') {
      const tool = await apiRequest(`/api/tools/${selectedToolId}`);
      const demoDeposit = Math.round(tool.daily_price * 1.5);

      app.innerHTML = `
        <div class="card auth-box" style="max-width:860px;">
          <button class="btn btn-gray" style="margin-bottom:16px;" onclick="navigate('renter-search')">← العودة للبحث</button>
          <div id="inline-msg"></div>
          <div class="grid-2">
            <div>
              <div class="tool-img" style="height:260px; border-radius:12px;">
                ${tool.photo && tool.photo.startsWith('data:') ? `<img src="${tool.photo}" alt="${tool.name}">` : tool.photo}
              </div>
              <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
                <span class="badge badge-accepted">الحالة: ${tool.status}</span>
                <span class="badge badge-neutral">${tool.category}</span>
                <span class="badge badge-neutral">📍 ${tool.area}</span>
              </div>
            </div>
            <div>
              <h2>${tool.name}</h2>
              <p style="font-size:20px; font-weight:800; color:var(--primary); margin:8px 0;">${tool.daily_price} ج.م / يوم</p>
              <p class="subtitle">${tool.description}</p>
              <p style="font-size:14px; margin-bottom:16px;"><b>المالك:</b> ${tool.owner_name} | <b>نقطة التسليم المبدئية:</b> ${tool.area}</p>

              <div style="background:#F4F8F4; padding:16px; border-radius:10px; border:1px solid var(--success-bg);">
                <h4>طلب حجز لمدة محددة</h4>
                <div class="grid-2" style="margin-top:8px;">
                  <div class="form-group"><label>تاريخ البداية</label><input type="date" id="book-start" onchange="updatePriceBreakdown(${tool.daily_price}, ${demoDeposit})" /></div>
                  <div class="form-group"><label>تاريخ النهاية</label><input type="date" id="book-end" onchange="updatePriceBreakdown(${tool.daily_price}, ${demoDeposit})" /></div>
                </div>
                <div id="price-breakdown" class="subtitle">اختر تاريخ البداية والنهاية لحساب التكلفة ومبلغ التأمين.</div>
                <button class="btn btn-primary btn-block" onclick="submitBookingRequest(${tool.id})">إرسال طلب حجز لمدة محددة</button>
              </div>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // 7, 10, 11. Renter Bookings ("طلباتي")
    if (currentScreen === 'renter-bookings') {
      const myBookings = await apiRequest('/api/bookings?role=renter');
      app.innerHTML = `
        ${alertHtml}
        <div class="meta-row" style="margin-bottom:16px;">
          <div><h1>طلباتي</h1><p class="subtitle" style="margin:0;">متابعة حالة طلبات الحجز والاستلام والإرجاع</p></div>
          <button class="btn btn-outline" onclick="navigate('renter-search')">+ حجز عِدّة أخرى</button>
        </div>

        ${myBookings.length === 0 ? `
          <div class="state-box">
            <h3>لا توجد طلبات حجز حتى الآن</h3>
            <button class="btn btn-primary" style="margin-top:12px;" onclick="navigate('renter-search')">الذهاب للبحث</button>
          </div>
        ` : myBookings.map(b => {
          const days = calcDays(b.start_date, b.end_date);
          const rentAmount = days * b.daily_price;
          return `
            <div class="card">
              <div class="meta-row" style="margin-bottom:12px;">
                <h3>طلب #${b.id} — ${b.tool_name}</h3>
                ${getStatusBadge(b.status)}
              </div>
              <div class="steps">
                <div class="step done">1. إرسال الطلب</div>
                <div class="step ${b.status === 'مقبول' || b.status === 'مكتمل' ? 'done' : (b.status === 'بانتظار الموافقة' ? 'current' : '')}">2. موافقة المالك</div>
                <div class="step ${b.paid ? 'done' : (b.status === 'مقبول' ? 'current' : '')}">3. إتمام الدفع</div>
                <div class="step ${b.renter_received ? 'done' : (b.owner_handed_over ? 'current' : '')}">4. استلام العِدّة</div>
                <div class="step ${b.status === 'مكتمل' ? 'done' : (b.renter_received ? 'current' : '')}">5. الإرجاع واسترداد التأمين</div>
              </div>
              <p style="font-size:14px; margin-bottom:12px;">
                <b>الفترة:</b> من ${b.start_date} إلى ${b.end_date} (${days} أيام) |
                <b>الإيجار:</b> ${rentAmount} ج.م | <b>مبلغ التأمين:</b> ${b.demo_deposit} ج.م
              </p>

              ${b.status === 'بانتظار الموافقة' ? `<div class="alert alert-warning" style="margin-bottom:0;">طلبك قيد المراجعة من المالك.</div>` : ''}
              ${b.status === 'مرفوض' ? `
                <div class="alert alert-error">تم رفض طلب الحجز من المالك.</div>
                <button class="btn btn-primary" onclick="navigate('renter-search')">العودة للبحث عن عِدّة أخرى</button>
              ` : ''}
              ${b.status === 'مقبول' && !b.paid ? `
                <div class="alert alert-success">وافق المالك على طلبك وحدد نقطة التسليم في (${b.pickup_location || b.tool_area}). يرجى إتمام الدفع للمتابعة.</div>
                <button class="btn btn-primary" onclick="navigate('demo-payment', ${b.id})">الانتقال للدفع (${rentAmount + b.demo_deposit} ج.م)</button>
              ` : ''}

              ${b.paid ? `
                <div style="background:#F4F8F4; padding:12px; border-radius:8px; margin-bottom:12px; font-size:14px; border:1px solid var(--success-bg);">
                  <b>📍 بيانات الاستلام والتنسيق مع المالك:</b><br>
                  <span>المالك: <b>${b.owner_name}</b> — هاتف التواصل: <b>${b.owner_phone}</b></span><br>
                  <span>نقطة التسليم والإرجاع: <b>${b.pickup_location || b.tool_area}</b> | الموعد: <b>${b.pickup_time || 'بالتنسيق هاتفياً'}</b></span>
                </div>
              ` : ''}

              ${b.paid && !b.owner_handed_over ? `<div class="alert alert-success" style="margin-bottom:0;">✅ تم تأكيد الدفع. توجه لنقطة التسليم في الموعد المحدد لتأكيد الاستلام من المالك.</div>` : ''}
              ${b.owner_handed_over && !b.renter_received ? `
                <div class="alert alert-warning">قام المالك بتسليم العِدّة في (${b.pickup_location || b.tool_area}). اضغط لتأكيد الاستلام:</div>
                <button class="btn btn-success" onclick="bookingAction(${b.id}, 'receive')">استلام العدة</button>
              ` : ''}
              ${b.renter_received && !b.renter_returned ? `
                <div class="alert alert-success">العِدّة بحوزتك حالياً. عند الانتهاء أعدها لنفس نقطة التسليم (${b.pickup_location || b.tool_area}) وأكد الإرجاع:</div>
                <div class="form-group">
                  <input type="text" id="return-note-${b.id}" placeholder="تفاصيل الإرجاع (مثال: تم التسليم في نفس النقطة الساعة 6 مساءً)" />
                </div>
                <button class="btn btn-warning" onclick="submitRenterReturn(${b.id})">إرجاع العدة</button>
              ` : ''}
              ${b.renter_returned && b.status !== 'مكتمل' ? `<div class="alert alert-warning" style="margin-bottom:0;">تم إرسال تأكيد الإرجاع (${b.return_note}). في انتظار تأكيد المالك لاسترداد التأمين (${b.demo_deposit} ج.م).</div>` : ''}
              ${b.status === 'مكتمل' ? `<div class="alert alert-success" style="margin-bottom:0;">🎉 اكتمل الحجز وتم إرجاع العِدّة واسترداد مبلغ التأمين (${b.demo_deposit} ج.م).</div>` : ''}
            </div>
          `;
        }).join('')}
      `;
      return;
    }

    // 9. Payment
    if (currentScreen === 'demo-payment') {
      const bookings = await apiRequest('/api/bookings?role=renter');
      const b = bookings.find(item => item.id === selectedBookingId);
      if (!b) return navigate('renter-bookings');
      const days = calcDays(b.start_date, b.end_date);
      const rentAmount = days * b.daily_price;
      const total = rentAmount + b.demo_deposit;

      app.innerHTML = `
        <div class="card auth-box">
          <h2>تأكيد الدفع والتأمين</h2>
          <p class="subtitle">سداد قيمة الإيجار ومبلغ التأمين المسترد عند إرجاع العِدّة</p>
          <div id="payment-feedback"></div>
          <div class="card" style="background:#F7F9F7; box-shadow:none;">
            <p><b>العِدّة:</b> ${b.tool_name}</p>
            <p><b>نقطة الاستلام:</b> ${b.pickup_location || b.tool_area}</p>
            <p><b>قيمة الإيجار (${days} أيام):</b> ${rentAmount} ج.م</p>
            <p><b>مبلغ التأمين (يُسترد عند الإرجاع):</b> ${b.demo_deposit} ج.م</p>
            <hr style="margin:10px 0; border:0; border-top:1px solid var(--border);" />
            <p style="font-size:18px; color:var(--primary);"><b>الإجمالي: ${total} ج.م</b></p>
          </div>
          <div style="display:flex; flex-direction:column; gap:10px;">
            <button class="btn btn-success btn-block" onclick="simulatePayment(${b.id}, true)">تأكيد الدفع والمتابعة</button>
            <button class="btn btn-danger btn-block" onclick="simulatePayment(${b.id}, false)">تعذر الدفع (إلغاء العملية)</button>
            <button class="btn btn-gray btn-block" onclick="navigate('renter-bookings')">العودة لطلباتي</button>
          </div>
        </div>
      `;
      return;
    }

    // 12. Contact Administration
    if (currentScreen === 'contact-admin') {
      const myMessages = await apiRequest('/api/messages');
      app.innerHTML = `
        <div class="auth-box" style="max-width:760px;">
          ${alertHtml}
          <div class="card">
            <h2>رسالة للإدارة</h2>
            <p class="subtitle">أرسل رسالتك أو استفسارك لإدارة المنصة</p>
            <form onsubmit="sendMessageToAdmin(event)">
              <div class="form-group"><label>نص الرسالة</label><textarea id="admin-msg-text" rows="4" required placeholder="اكتب رسالتك هنا..."></textarea></div>
              <button type="submit" class="btn btn-primary">إرسال الرسالة</button>
            </form>
          </div>
          <div class="card">
            <h3>الرسائل المرسلة (${myMessages.length})</h3>
            ${myMessages.length === 0 ? `<div class="state-box">لا توجد رسائل مرسلة بعد.</div>` : myMessages.map(m => `
              <div style="padding:12px; border-bottom:1px solid var(--border);">
                <div class="meta-row" style="margin-bottom:4px;"><span>رسالة #${m.id}</span><span>📅 ${m.date}</span></div>
                <p>${m.text}</p>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      return;
    }

    // 13. Admin Login
    if (currentScreen === 'admin-login') {
      app.innerHTML = `
        <div class="card auth-box">
          <h2>دخول لوحة الإدارة</h2>
          <p class="subtitle">أدخل بيانات الدخول الخاصة بمسؤول النظام</p>
          <div id="inline-msg"></div>
          <form onsubmit="handleAdminLogin(event)">
            <div class="form-group"><label>البريد الإلكتروني</label><input type="email" id="adm-email" required /></div>
            <div class="form-group"><label>كلمة المرور</label><input type="password" id="adm-pass" required /></div>
            <button type="submit" class="btn btn-primary btn-block">تأكيد الدخول</button>
          </form>
        </div>
      `;
      return;
    }

    // 14. Admin Panel Home
    if (currentScreen === 'admin-home' && isAdmin) {
      const data = await apiRequest('/api/admin/overview');
      const unread = data.messages.filter(m => !m.is_read).length;
      app.innerHTML = `
        ${alertHtml}
        <h1>لوحة تحكم الإدارة</h1>
        <p class="subtitle">إدارة الرسائل ومراجعة الحسابات والمحتوى</p>
        <div class="grid-tools">
          <div class="card">
            <h3>📩 رسائل المستخدمين</h3>
            <p class="subtitle">إجمالي الرسائل: ${data.messages.length} (${unread} غير مقروءة)</p>
            <button class="btn btn-primary btn-block" onclick="navigate('admin-messages')">فتح الرسائل</button>
          </div>
          <div class="card">
            <h3>👥 مراجعة الحسابات</h3>
            <p class="subtitle">إجمالي الحسابات: ${data.users.length}</p>
            <button class="btn btn-primary btn-block" onclick="navigate('admin-review')">مراجعة الحسابات</button>
          </div>
          <div class="card">
            <h3>🛠️ مراجعة المحتوى</h3>
            <p class="subtitle">إجمالي العدد: ${data.tools.length}</p>
            <button class="btn btn-primary btn-block" onclick="navigate('admin-review')">مراجعة المحتوى</button>
          </div>
        </div>
      `;
      return;
    }

    // 15. Admin Messages Inbox
    if (currentScreen === 'admin-messages' && isAdmin) {
      const messages = await apiRequest('/api/messages');
      const activeMsg = selectedAdminMsgId ? messages.find(m => m.id === selectedAdminMsgId) : null;
      if (activeMsg && !activeMsg.is_read) {
        await apiRequest(`/api/admin/messages/${activeMsg.id}/read`, 'POST');
        activeMsg.is_read = 1;
      }

      app.innerHTML = `
        <h1>رسائل المستخدمين</h1>
        <div class="grid-2">
          <div class="card">
            <h3>الرسائل الواردة (${messages.length})</h3>
            ${messages.length === 0 ? `<div class="state-box">لا توجد رسائل.</div>` : messages.map(m => `
              <div onclick="navigate('admin-messages', ${m.id})" style="padding:12px; border:1px solid var(--border); border-radius:8px; margin-bottom:10px; cursor:pointer; background:${selectedAdminMsgId === m.id ? 'var(--success-bg)' : '#fff'}">
                <div class="meta-row" style="margin:0;">
                  <b>${m.sender_name} (${m.account_type})</b>
                  <span class="badge ${m.is_read ? 'badge-neutral' : 'badge-pending'}">${m.is_read ? 'مقروءة' : 'جديدة'}</span>
                </div>
                <p class="subtitle" style="margin:4px 0;">${m.text.slice(0, 50)}...</p>
                <small class="subtitle">📅 ${m.date}</small>
              </div>
            `).join('')}
          </div>
          <div class="card">
            <h3>تفاصيل الرسالة</h3>
            ${!activeMsg ? `<div class="state-box">اختر رسالة لعرض تفاصيلها</div>` : `
              <p><b>المرسل:</b> ${activeMsg.sender_name} (${activeMsg.account_type})</p>
              <p><b>البريد الإلكتروني:</b> ${activeMsg.sender_email}</p>
              <p><b>التاريخ:</b> ${activeMsg.date}</p>
              <hr style="margin:12px 0; border:0; border-top:1px solid var(--border);" />
              <p style="background:#F7F9F7; padding:14px; border-radius:8px;">${activeMsg.text}</p>
            `}
          </div>
        </div>
      `;
      return;
    }

    // 16. Admin Accounts & Content Review
    if (currentScreen === 'admin-review' && isAdmin) {
      const data = await apiRequest('/api/admin/overview');
      app.innerHTML = `
        <h1>مراجعة الحسابات والمحتوى</h1>
        <div class="card">
          <h3>الحسابات المسجلة (${data.users.length})</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>الرقم</th><th>الاسم</th><th>البريد الإلكتروني</th><th>الهاتف</th><th>نوع الحساب</th></tr></thead>
              <tbody>
                ${data.users.map(u => `
                  <tr>
                    <td>#${u.id}</td><td><b>${u.name}</b></td><td>${u.email}</td><td>${u.phone}</td>
                    <td><span class="badge ${u.account_type === 'مالك' ? 'badge-pending' : 'badge-accepted'}">${u.account_type}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <h3>المحتوى / العدد المنشورة (${data.tools.length})</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>الرقم</th><th>العِدّة</th><th>المالك</th><th>الفئة</th><th>المنطقة</th><th>السعر</th><th>الحالة</th></tr></thead>
              <tbody>
                ${data.tools.map(t => `
                  <tr>
                    <td>#${t.id}</td><td><b>${t.name}</b></td><td>${t.owner_name}</td><td>${t.category}</td><td>${t.area}</td><td>${t.daily_price} ج.م</td>
                    <td><span class="badge badge-accepted">${t.status}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
  } catch (err) {
    app.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}