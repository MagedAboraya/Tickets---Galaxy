require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

const commands = [];
const commandsPath = path.join(__dirname, 'commands');

fs.readdirSync(commandsPath).filter(f => f.endsWith('.js')).forEach(file => {
  const command = require(path.join(commandsPath, file));
  if (command.data) commands.push(command.data.toJSON());
});

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
  try {
    console.log(`🔄 جاري تسجيل ${commands.length} أمر...`);

    // تسجيل على مستوى السيرفر (أسرع)
    if (process.env.GUILD_ID) {
      await rest.put(
        Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
        { body: commands }
      );
      console.log(`✅ تم تسجيل الأوامر على السيرفر: ${process.env.GUILD_ID}`);
    } else {
      // تسجيل عالمي (يستغرق حتى ساعة)
      await rest.put(
        Routes.applicationCommands(process.env.CLIENT_ID),
        { body: commands }
      );
      console.log('✅ تم تسجيل الأوامر عالمياً');
    }
  } catch (err) {
    console.error('❌ خطأ في تسجيل الأوامر:', err);
  }
})();
