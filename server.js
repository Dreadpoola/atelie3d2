const express = require('express');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'datos.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── Base de datos JSON (sin dependencias nativas) ──
function leerDB() {
  if (!fs.existsSync(DB_FILE)) {
    const inicial = {
      config: {
        meta: 20000,
        recaudado_base: 6800,
        email_from: '',
        email_pass: '',
        email_host: 'smtp.gmail.com'
      },
      inversores: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(inicial, null, 2));
    return inicial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function guardarDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// ── Email ──
function getTransporter(cfg) {
  if (!cfg.email_from || !cfg.email_pass) return null;
  return nodemailer.createTransport({
    host: cfg.email_host || 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: { user: cfg.email_from, pass: cfg.email_pass }
  });
}

async function enviarCertificado(inv, cfg) {
  const t = getTransporter(cfg);
  if (!t) return;
  const html = `
  <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px">
    <h2 style="color:#1c1c1e">Bienvenido, accionista!</h2>
    <p>Hola <strong>${inv.nombre}</strong>,</p>
    <p>Tu inversion en <strong>Atelie 3D</strong> fue confirmada.</p>
    <div style="background:#f2f2f7;border-radius:12px;padding:20px;margin:16px 0">
      <p style="margin:4px 0"><strong>Nivel:</strong> ${inv.tier}</p>
      <p style="margin:4px 0"><strong>Inversion:</strong> USD ${inv.monto}</p>
      <p style="margin:4px 0"><strong>Participacion:</strong> ${inv.acciones}%</p>
      <p style="margin:4px 0"><strong>Fecha:</strong> ${inv.fecha}</p>
    </div>
    <p style="color:#8e8e93;font-size:13px">Atelie 3D - Uruguay</p>
  </div>`;
  try {
    await t.sendMail({
      from: `"Atelie 3D" <${cfg.email_from}>`,
      to: inv.email,
      subject: 'Sos accionista de Atelie 3D!',
      html
    });
    console.log('Email enviado a:', inv.email);
  } catch (e) {
    console.log('Email no enviado (configurar SMTP en admin):', e.message);
  }
}

// ── API ──
app.get('/api/proyecto', (req, res) => {
  const db = leerDB();
  const totalInvertido = db.inversores.reduce((s, i) => s + i.monto, 0);
  const recaudado = db.config.recaudado_base + totalInvertido;
  const lista = [...db.inversores].reverse().slice(0, 20);
  res.json({
    meta: db.config.meta,
    recaudado,
    count: db.inversores.length + 14,
    lista
  });
});

app.post('/api/invertir', async (req, res) => {
  const { nombre, apellido, email, telefono, tier, monto, acciones } = req.body;
  if (!nombre || !email || !monto) return res.status(400).json({ error: 'Datos incompletos' });
  const db = leerDB();
  const inv = {
    id: Date.now(),
    nombre, apellido: apellido || '',
    email, telefono: telefono || '',
    tier, monto: parseFloat(monto),
    acciones: parseFloat(acciones),
    fecha: new Date().toLocaleString('es-UY')
  };
  db.inversores.push(inv);
  guardarDB(db);
  await enviarCertificado(inv, db.config);
  res.json({ ok: true, id: inv.id });
});

app.get('/api/admin/inversores', (req, res) => {
  const db = leerDB();
  const totalInvertido = db.inversores.reduce((s, i) => s + i.monto, 0);
  res.json({
    lista: [...db.inversores].reverse(),
    total_recaudado: totalInvertido,
    total_inversores: db.inversores.length
  });
});

app.get('/api/admin/config', (req, res) => {
  const db = leerDB();
  res.json(db.config);
});

app.post('/api/admin/config', (req, res) => {
  const db = leerDB();
  const { email_from, email_pass, email_host, meta } = req.body;
  if (email_from !== undefined) db.config.email_from = email_from;
  if (email_pass !== undefined) db.config.email_pass = email_pass;
  if (email_host !== undefined) db.config.email_host = email_host;
  if (meta !== undefined) db.config.meta = parseFloat(meta);
  guardarDB(db);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log('');
  console.log('  Atelie 3D corriendo en http://localhost:' + PORT);
  console.log('  Panel admin: http://localhost:' + PORT + '/admin.html');
  console.log('');
});
