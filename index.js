const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const axios = require('axios');
const fs = require('fs');

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const sock = makeWASocket({ logger: pino({ level: 'silent' }), auth: state, printQRInTerminal: true });
  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) startBot();
    } else if (connection === 'open') console.log('BOT_KING_PRATAMA ONLINE!');
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const from = msg.key.remoteJid;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    if (!text.startsWith('.')) return;
    const cmd = text.toLowerCase().split(' ')[0];
    const args = text.split(' ').slice(1).join(' ');

    // .ping / .menu - VIDEO GOJO
    if (cmd === '.ping' || cmd === '.menu') {
      const now = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      const caption = `*BOT_KING_PRATAMA* 👑\n\nPong! Mao di bantu apa hari ini?\n📅 ${now} WIB\n📍 Jakarta, Indonesia\n\n*FITUR:*\n.ping - Menu ini\n.cuaca [kota] - Cek cuaca\n.jam - Jam real-time\n.quote - Kata bijak\n.truth - Truth\n.dare - Dare\n.sticker - Foto jadi stiker\n\nKetik .ping buat balik ke sini!`;
      const video = fs.readFileSync('./ssstik.io_1796325634302.mp4');
      await sock.sendMessage(from, { video: video, caption: caption, gifPlayback: true }, { quoted: msg });
    }

    // .cuaca
    if (cmd === '.cuaca') {
      try {
        const kota = args || 'Jakarta';
        const res = await axios.get(`https://wttr.in/${kota}?format=j1`);
        const c = res.data.current_condition[0];
        await sock.sendMessage(from, { text: `🌤️ *CUACA ${kota.toUpperCase()}*\n\nSuhu: ${c.temp_C}°C (Terasa ${c.feelsLikeC}°C)\nKondisi: ${c.weatherDesc[0].value}\nKelembapan: ${c.humidity}%\nAngin: ${c.windspeedKmph} km/j` }, { quoted: msg });
      } catch { await sock.sendMessage(from, { text: 'Kota gak ketemu, coba .cuaca Bandung' }, { quoted: msg }); }
    }

    // .jam
    if (cmd === '.jam') {
      const jam = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      await sock.sendMessage(from, { text: `🕐 *JAM SEKARANG*\n${jam} WIB\nLokasi: Jakarta` }, { quoted: msg });
    }

    // .quote
    if (cmd === '.quote') {
      const quotes = ['Jangan takut gagal, takutlah gak pernah coba.', 'Konsisten kecil lebih baik dari semangat besar sesaat.', 'Gojo aja kuat karena latihan, lu juga bisa.'];
      await sock.sendMessage(from, { text: `💡 *QUOTE*\n\n"${quotes[Math.floor(Math.random()*quotes.length)]}"` }, { quoted: msg });
    }

    // .truth / .dare
    if (cmd === '.truth') {
      const t = ['Siapa crush lu sekarang? Jujur!', 'Pernah stalking mantan sampe jam berapa?', 'Apa rahasia yang belum pernah lu bilang ke siapapun?'];
      await sock.sendMessage(from, { text: `😳 *TRUTH*\n\n${t[Math.floor(Math.random()*t.length)]}` }, { quoted: msg });
    }
    if (cmd === '.dare') {
      const d = ['Chat crush lu "hai" sekarang!', 'Ganti foto profil lu jadi foto jelek lu 1 jam!', 'VN nyanyi lagu galau dan kirim ke grup!'];
      await sock.sendMessage(from, { text: `🔥 *DARE*\n\n${d[Math.floor(Math.random()*d.length)]}` }, { quoted: msg });
    }
  });
}
startBot();
