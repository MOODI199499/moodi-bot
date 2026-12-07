const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
const ffmpeg = require('fluent-ffmpeg');

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_moodi');
    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: true,
        browser: ['MOODI Bot', 'Chrome', '1.0']
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection } = update;
        if (connection === 'open') console.log('MOODI Bot شغال ✅');
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;

        const videoMsg = msg.message.videoMessage;
        if (videoMsg) {
            await sock.sendMessage(from, { text: 'تمام يا صاحبي، MOODI بيعملك الاستيكر بصوت... 🎙️' });
            const stream = await sock.downloadMediaMessage(msg);
            fs.writeFileSync('input.mp4', stream);
            ffmpeg('input.mp4')
                .outputOptions(['-vf scale=512:512', '-t 10', '-c:v libx264', '-c:a aac'])
                .save('moodi_sticker.mp4')
                .on('end', async () => {
                    await sock.sendMessage(from, {
                        video: fs.readFileSync('moodi_sticker.mp4'),
                        caption: 'Made by MOODI 🤙',
                        gifPlayback: false,
                        sticker: true 
                    });
                    fs.unlinkSync('input.mp4');
                    fs.unlinkSync('moodi_sticker.mp4');
                });
        }
        if (msg.message.conversation?.toLowerCase().includes('هاي')) {
            await sock.sendMessage(from, { text: 'اهلا بيك في بوت MOODI 🔥 ابعت فيديو وانا احولهولك استيكر بصوت' });
        }
    });
}
start();
