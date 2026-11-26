# عِدّة (EDDA) - منصة تأجير المعدات بين الأفراد | Python stdlib + SQLite
import sqlite3, json, hashlib, secrets, os, re, mimetypes, datetime as dt
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

ROOT = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(ROOT, 'public')
DB = os.path.join(ROOT, 'edda.db')

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    pw TEXT NOT NULL,
    salt TEXT NOT NULL,
    account_type TEXT NOT NULL,
    created TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER,
    is_admin INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tools (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    daily_price REAL NOT NULL,
    area TEXT NOT NULL,
    status TEXT DEFAULT 'متاح',
    photo TEXT DEFAULT '🛠️',
    created TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tool_id INTEGER NOT NULL REFERENCES tools(id),
    renter_id INTEGER NOT NULL REFERENCES users(id),
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    status TEXT DEFAULT 'بانتظار الموافقة',
    demo_deposit REAL NOT NULL,
    paid INTEGER DEFAULT 0,
    pickup_location TEXT DEFAULT '',
    pickup_time TEXT DEFAULT '',
    return_note TEXT DEFAULT '',
    owner_handed_over INTEGER DEFAULT 0,
    renter_received INTEGER DEFAULT 0,
    renter_returned INTEGER DEFAULT 0,
    owner_received_back INTEGER DEFAULT 0,
    deposit_refunded INTEGER DEFAULT 0,
    created TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    text TEXT NOT NULL,
    date TEXT NOT NULL,
    is_read INTEGER DEFAULT 0
);
"""

class Err(Exception):
    def __init__(self, msg, code=400):
        self.msg, self.code = msg, code

def db():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    return c

def hp(p, salt):
    return hashlib.pbkdf2_hmac('sha256', p.encode(), bytes.fromhex(salt), 100000).hex()

def rows(c, q, a=()):
    return [dict(r) for r in c.execute(q, a).fetchall()]

def mk_token(c, uid=None, is_admin=0):
    t = secrets.token_hex(16)
    c.execute('INSERT INTO sessions(token, user_id, is_admin) VALUES(?,?,?)', (t, uid, is_admin))
    return t

def mk_user(c, name, email, phone, pw, account_type):
    salt = secrets.token_hex(8)
    return c.execute(
        'INSERT INTO users(name, email, phone, pw, salt, account_type) VALUES(?,?,?,?,?,?)',
        (name, email, phone, hp(pw, salt), salt, account_type)
    ).lastrowid

def init():
    c = db()
    c.executescript(SCHEMA)
    if not c.execute('SELECT 1 FROM users').fetchone():
        renter_id = mk_user(c, 'أحمد محمود', 'renter@edda.com', '01012345678', '123456', 'مستأجر')
        owner_id = mk_user(c, 'محمد سعيد', 'owner@edda.com', '01122334455', '123456', 'مالك')

        sample_tools = [
            (owner_id, 'شنيور دقاق بوش 800 وات', 'عدد كهربائية', 'شنيور قوي مناسب للحوائط الخرسانية والخشب والمعادن، يعمل بكفاءة عالية.', 120, 'سموحة - الإسكندرية', 'متاح', '🔌'),
            (owner_id, 'سلم ألومنيوم مفصلي 4 متر', 'سلالم وسقالات', 'سلم خفيف الوزن وقوي التحمل لأعمال الدهانات والصيانة المنزلية.', 90, 'سيدي جابر - الإسكندرية', 'متاح', '🪜'),
            (owner_id, 'صاروخ تقطيع 9 بوصة', 'عدد كهربائية', 'صاروخ تقطيع وجلخ للحديد والرخام بحالة ممتازة.', 150, 'ميامي - الإسكندرية', 'متاح', '⚙️')
        ]
        for t in sample_tools:
            c.execute('INSERT INTO tools(owner_id, name, category, description, daily_price, area, status, photo) VALUES(?,?,?,?,?,?,?,?)', t)

        c.execute(
            'INSERT INTO bookings(tool_id, renter_id, start_date, end_date, status, demo_deposit, pickup_location, pickup_time) VALUES(?,?,?,?,?,?,?,?)',
            (1, renter_id, '2026-12-01', '2026-12-03', 'بانتظار الموافقة', 180, 'سموحة - الإسكندرية', 'الساعة 5:00 مساءً')
        )
        c.execute(
            'INSERT INTO messages(user_id, text, date, is_read) VALUES(?,?,?,?)',
            (renter_id, 'أهلاً بالإدارة، هل يمكن زيادة مدة الحجز لأكثر من أسبوع؟', '2026-11-26', 0)
        )
    c.commit()
    c.close()

def pdate(x):
    try:
        return dt.date.fromisoformat(str(x))
    except Exception:
        raise Err('تاريخ غير صحيح')

def api(h, m, p, q):
    c = db()
    sess = h.session(c)
    try:
        if m == 'POST' and p == '/api/register':
            b = h.body()
            name = str(b.get('name', '')).strip()
            email = str(b.get('email', '')).lower().strip()
            phone = str(b.get('phone', '')).strip()
            pw = str(b.get('password', ''))
            acc_type = b.get('accountType')
            if acc_type not in ('مالك', 'مستأجر'):
                raise Err('نوع الحساب يجب أن يكون مالك أو مستأجر')
            if len(name) < 3 or not re.match(r'^[^@\s]+@[^@\s]+\.\w+$', email) or not re.match(r'^01\d{9}$', phone) or len(pw) < 6:
                raise Err('يرجى مراجعة البيانات: الاسم، بريد صحيح، هاتف مصري 11 رقم، وكلمة مرور 6 أحرف على الأقل')
            try:
                uid = mk_user(c, name, email, phone, pw, acc_type)
            except sqlite3.IntegrityError:
                raise Err('البريد الإلكتروني مسجل بالفعل')
            r = {'token': mk_token(c, uid=uid), 'user': {'id': uid, 'name': name, 'email': email, 'phone': phone, 'accountType': acc_type}}

        elif m == 'POST' and p == '/api/login':
            b = h.body()
            email = str(b.get('email', '')).lower().strip()
            pw = str(b.get('password', ''))
            u = c.execute('SELECT * FROM users WHERE email=?', (email,)).fetchone()
            if not u or hp(pw, u['salt']) != u['pw']:
                raise Err('بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني وكلمة المرور.', 401)
            r = {
                'token': mk_token(c, uid=u['id']),
                'user': {'id': u['id'], 'name': u['name'], 'email': u['email'], 'phone': u['phone'], 'accountType': u['account_type']}
            }

        elif m == 'POST' and p == '/api/admin/login':
            b = h.body()
            if str(b.get('email', '')).lower().strip() != 'admin@edda.com' or str(b.get('password', '')) != '123456':
                raise Err('بيانات دخول الإدارة غير صحيحة.', 401)
            r = {'token': mk_token(c, is_admin=1), 'isAdmin': True}

        elif m == 'GET' and p == '/api/me':
            if not sess:
                raise Err('غير مسجل الدخول', 401)
            if sess['is_admin']:
                r = {'isAdmin': True}
            else:
                u = c.execute('SELECT id, name, email, phone, account_type as accountType FROM users WHERE id=?', (sess['user_id'],)).fetchone()
                r = {'user': dict(u), 'isAdmin': False}

        elif m == 'GET' and p == '/api/tools':
            w, a = ['1=1'], []
            if q.get('q'):
                w.append('(t.name LIKE ? OR t.description LIKE ?)')
                a += ['%' + q['q'] + '%'] * 2
            if q.get('category'):
                w.append('t.category=?')
                a.append(q['category'])
            if q.get('area'):
                w.append('t.area=?')
                a.append(q['area'])
            if q.get('owner_id'):
                w.append('t.owner_id=?')
                a.append(int(q['owner_id']))
            r = rows(c, f"SELECT t.*, u.name as owner_name FROM tools t JOIN users u ON u.id=t.owner_id WHERE {' AND '.join(w)} ORDER BY t.id DESC", a)

        elif m == 'GET' and re.fullmatch(r'/api/tools/\d+', p):
            tid = int(p.split('/')[-1])
            res = rows(c, "SELECT t.*, u.name as owner_name FROM tools t JOIN users u ON u.id=t.owner_id WHERE t.id=?", (tid,))
            if not res:
                raise Err('العِدّة غير موجودة', 404)
            r = res[0]

        elif m == 'POST' and p == '/api/tools':
            if not sess or sess['is_admin']:
                raise Err('يجب تسجيل الدخول كمالك', 401)
            u = c.execute('SELECT * FROM users WHERE id=?', (sess['user_id'],)).fetchone()
            if u['account_type'] != 'مالك':
                raise Err('هذه الصلاحية للمالك فقط', 403)
            b = h.body()
            name = str(b.get('name', '')).strip()
            price = float(b.get('daily_price', 0))
            if len(name) < 2 or price <= 0:
                raise Err('يرجى إدخال اسم العِدّة وسعر يومي صحيح')
            tid = c.execute(
                'INSERT INTO tools(owner_id, name, category, description, daily_price, area, status, photo) VALUES(?,?,?,?,?,?,?,?)',
                (u['id'], name, b.get('category', 'أخرى'), b.get('description', ''), price, b.get('area', ''), b.get('status', 'متاح'), b.get('photo', '🛠️'))
            ).lastrowid
            r = {'id': tid}

        elif m == 'POST' and p == '/api/bookings':
            if not sess or sess['is_admin']:
                raise Err('يجب تسجيل الدخول كمستأجر', 401)
            b = h.body()
            t = c.execute('SELECT * FROM tools WHERE id=?', (b.get('tool_id'),)).fetchone()
            if not t:
                raise Err('العِدّة غير موجودة', 404)
            if t['owner_id'] == sess['user_id']:
                raise Err('لا يمكنك حجز عِدّة تملكها')
            a, z = pdate(b.get('start_date')), pdate(b.get('end_date'))
            if z < a:
                raise Err('تاريخ النهاية يجب أن يكون بعد أو يساوي تاريخ البداية')
            deposit = round(t['daily_price'] * 1.5)
            bid = c.execute(
                'INSERT INTO bookings(tool_id, renter_id, start_date, end_date, demo_deposit, pickup_location) VALUES(?,?,?,?,?,?)',
                (t['id'], sess['user_id'], a.isoformat(), z.isoformat(), deposit, t['area'])
            ).lastrowid
            r = {'id': bid}

        elif m == 'GET' and p == '/api/bookings':
            if not sess or sess['is_admin']:
                raise Err('غير مصرح', 401)
            role = q.get('role', 'renter')
            cond = 't.owner_id=?' if role == 'owner' else 'b.renter_id=?'
            sql = f"""
                SELECT b.*, t.name as tool_name, t.area as tool_area, t.daily_price, t.owner_id,
                       uo.name as owner_name, uo.phone as owner_phone,
                       ur.name as renter_name, ur.phone as renter_phone
                FROM bookings b
                JOIN tools t ON t.id=b.tool_id
                JOIN users uo ON uo.id=t.owner_id
                JOIN users ur ON ur.id=b.renter_id
                WHERE {cond} ORDER BY b.id DESC
            """
            r = rows(c, sql, (sess['user_id'],))

        elif m == 'POST' and re.fullmatch(r'/api/bookings/\d+/action', p):
            if not sess or sess['is_admin']:
                raise Err('غير مصرح', 401)
            bid = int(p.split('/')[3])
            body = h.body()
            act = body.get('action')
            b = c.execute('SELECT b.*, t.owner_id, t.area as tool_area FROM bookings b JOIN tools t ON t.id=b.tool_id WHERE b.id=?', (bid,)).fetchone()
            if not b:
                raise Err('الطلب غير موجود', 404)

            if act == 'accept' and b['owner_id'] == sess['user_id']:
                loc = str(body.get('pickup_location') or b['tool_area']).strip()
                ptime = str(body.get('pickup_time') or 'بالتنسيق هاتفياً في يوم البداية').strip()
                c.execute("UPDATE bookings SET status='مقبول', pickup_location=?, pickup_time=? WHERE id=?", (loc, ptime, bid))
            elif act == 'reject' and b['owner_id'] == sess['user_id']:
                c.execute("UPDATE bookings SET status='مرفوض' WHERE id=?", (bid,))
            elif act == 'pay_success' and b['renter_id'] == sess['user_id']:
                c.execute("UPDATE bookings SET paid=1 WHERE id=?", (bid,))
            elif act == 'handover' and b['owner_id'] == sess['user_id']:
                c.execute("UPDATE bookings SET owner_handed_over=1 WHERE id=?", (bid,))
            elif act == 'receive' and b['renter_id'] == sess['user_id']:
                c.execute("UPDATE bookings SET renter_received=1 WHERE id=?", (bid,))
            elif act == 'return' and b['renter_id'] == sess['user_id']:
                rnote = str(body.get('return_note') or f"نفس نقطة الاستلام ({b['pickup_location'] or b['tool_area']})").strip()
                c.execute("UPDATE bookings SET renter_returned=1, return_note=? WHERE id=?", (rnote, bid))
            elif act == 'confirm_return' and b['owner_id'] == sess['user_id']:
                c.execute("UPDATE bookings SET owner_received_back=1, deposit_refunded=1, status='مكتمل' WHERE id=?", (bid,))
            else:
                raise Err('إجراء غير مسموح به', 403)
            r = {'ok': True}

        elif p == '/api/messages':
            if not sess:
                raise Err('غير مصرح', 401)
            if m == 'GET':
                if sess['is_admin']:
                    r = rows(c, "SELECT m.*, u.name as sender_name, u.email as sender_email, u.account_type FROM messages m JOIN users u ON u.id=m.user_id ORDER BY m.id DESC")
                else:
                    r = rows(c, "SELECT * FROM messages WHERE user_id=? ORDER BY id DESC", (sess['user_id'],))
            elif m == 'POST':
                text = str(h.body().get('text', '')).strip()
                if not text:
                    raise Err('يرجى كتابة نص الرسالة')
                today = dt.date.today().isoformat()
                mid = c.execute('INSERT INTO messages(user_id, text, date, is_read) VALUES(?,?,?,0)', (sess['user_id'], text, today)).lastrowid
                r = {'id': mid}

        elif m == 'POST' and re.fullmatch(r'/api/admin/messages/\d+/read', p):
            if not sess or not sess['is_admin']:
                raise Err('للإدارة فقط', 403)
            mid = int(p.split('/')[4])
            c.execute('UPDATE messages SET is_read=1 WHERE id=?', (mid,))
            r = {'ok': True}

        elif m == 'GET' and p == '/api/admin/overview':
            if not sess or not sess['is_admin']:
                raise Err('للإدارة فقط', 403)
            users = rows(c, 'SELECT id, name, email, phone, account_type FROM users ORDER BY id DESC')
            tools = rows(c, 'SELECT t.*, u.name as owner_name FROM tools t JOIN users u ON u.id=t.owner_id ORDER BY t.id DESC')
            messages = rows(c, 'SELECT m.*, u.name as sender_name, u.email as sender_email, u.account_type FROM messages m JOIN users u ON u.id=m.user_id ORDER BY m.id DESC')
            r = {'users': users, 'tools': tools, 'messages': messages}

        else:
            raise Err('المسار غير موجود', 404)

        c.commit()
        return 200, r
    except Err as e:
        return e.code, {'error': e.msg}
    finally:
        c.close()

class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def session(self, c):
        token = self.headers.get('Authorization', '').replace('Bearer ', '').strip()
        if not token:
            return None
        return c.execute('SELECT * FROM sessions WHERE token=?', (token,)).fetchone()

    def body(self):
        try:
            length = int(self.headers.get('Content-Length') or 0)
            return json.loads(self.rfile.read(length) or b'{}')
        except Exception:
            raise Err('بيانات غير صالحة')

    def out(self, code, data, ct):
        self.send_response(code)
        self.send_header('Content-Type', ct)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def go(self, m):
        u = urlparse(s.path) if False else urlparse(self.path)
        if u.path.startswith('/api/'):
            code, r = api(self, m, u.path, {k: v[0] for k, v in parse_qs(u.query).items()})
            return self.out(code, json.dumps(r, ensure_ascii=False).encode(), 'application/json; charset=utf-8')

        rel_path = u.path.lstrip('/') or 'index.html'
        file_path = os.path.normpath(os.path.join(PUBLIC_DIR, rel_path))
        if not file_path.startswith(PUBLIC_DIR) or not os.path.isfile(file_path):
            file_path = os.path.join(PUBLIC_DIR, 'index.html')

        mime, _ = mimetypes.guess_type(file_path)
        ct = (mime or 'text/html') + ('; charset=utf-8' if (mime or '').startswith('text/') or mime == 'application/javascript' else '')
        with open(file_path, 'rb') as f:
            self.out(200, f.read(), ct)

    do_GET = lambda self: self.go('GET')
    do_POST = lambda self: self.go('POST')

if __name__ == '__main__':
    init()
    port = int(os.environ.get('PORT', 8000))
    print(f'✅ منصة عِدّة شغالة الآن على: http://localhost:{port}')
    ThreadingHTTPServer(('0.0.0.0', port), H).serve_forever()