import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import fluent from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

fluent.setFfmpegPath(ffmpegInstaller.path);

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

function removeFile(file) {
  try {
    if (file && fs.existsSync(file)) fs.unlinkSync(file);
  } catch {}
}

export default {
  command: ['papanoel', 'vozsanta'],
  category: 'utils',
  description: 'Aplica un efecto de voz grave y cálido a una nota de voz.',
  run: async ({ sock, msg }) => {
    const quoted = msg.quoted;
    const media = quoted || msg;
    const mediaMessage = media.msg || media;
    const mime = mediaMessage.mimetype || '';

    if (!/^audio\//i.test(mime)) {
      return msg.reply('🎅 Responde a una nota de voz o audio con *!papanoel* para aplicarle el efecto.');
    }

    let inputPath;
    let outputPath;

    try {
      await msg.react('🕒');

      const audioBuffer = await media.download();
      if (!audioBuffer?.length) {
        await msg.react('❌');
        return msg.reply('No pude descargar ese audio. Inténtalo con otra nota de voz.');
      }

      if (audioBuffer.length > MAX_AUDIO_BYTES) {
        await msg.react('❌');
        return msg.reply('Ese audio supera el límite de 20 MB.');
      }

      const tmpDir = path.resolve('./tmp');
      fs.mkdirSync(tmpDir, { recursive: true });
      const id = randomUUID();
      inputPath = path.join(tmpDir, `papanoel_${id}_entrada`);
      outputPath = path.join(tmpDir, `papanoel_${id}.ogg`);
      fs.writeFileSync(inputPath, audioBuffer);

      await new Promise((resolve, reject) => {
        fluent(inputPath)
          .audioFilters([
            'asetrate=44100*0.82',
            'aresample=44100',
            'atempo=1.2195',
            'equalizer=f=150:t=q:w=1:g=4',
            'aecho=0.8:0.65:75:0.18',
            'alimiter=limit=0.95',
          ])
          .audioCodec('libopus')
          .audioFrequency(48000)
          .audioChannels(1)
          .format('ogg')
          .outputOptions('-b:a 64k', '-application voip')
          .on('error', reject)
          .on('end', resolve)
          .save(outputPath);
      });

      const result = fs.readFileSync(outputPath);
      await sock.sendMessage(msg.chat, {
        audio: result,
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true,
      }, { quoted: msg });

      await msg.react('🎅');
    } catch (error) {
      console.error('[papanoel]', error?.stack || error?.message || error);
      await msg.react('❌').catch(() => {});
      await msg.reply('No pude transformar el audio. Comprueba que FFmpeg esté instalado y vuelve a intentarlo.');
    } finally {
      removeFile(inputPath);
      removeFile(outputPath);
    }
  },
};
