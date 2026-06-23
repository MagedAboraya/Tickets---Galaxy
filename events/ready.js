const { ActivityType, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    console.log(`✅ البوت جاهز! تم تسجيل الدخول بـ ${client.user.tag}`);

    client.user.setPresence({
      activities: [{ name: '🎫 نظام التذاكر | /تذكرة', type: ActivityType.Watching }],
      status: 'online',
    });

    // إرسال إمبد فتح التذاكر في قناة فتح التذكرة
    await sendTicketPanel(client);
  },
};

async function sendTicketPanel(client) {
  try {
    const channel = await client.channels.fetch(config.openTicketChannel);
    if (!channel) return console.warn('⚠️ لم يتم العثور على قناة فتح التذكرة');

    // حذف رسائل البوت القديمة في القناة
    const messages = await channel.messages.fetch({ limit: 10 });
    const botMessages = messages.filter(m => m.author.id === client.user.id);
    for (const msg of botMessages.values()) {
      await msg.delete().catch(() => {});
    }

    const embed = new EmbedBuilder()
      .setTitle('🎫 نظام التذاكر')
      .setDescription(
        '**مرحباً بك في نظام الدعم!**\n\n' +
        'لفتح تذكرة دعم، انقر على الزر أدناه واختر نوع الدعم المطلوب.\n\n' +
        '📌 **تعليمات:**\n' +
        '• يُسمح بتذكرة واحدة فقط لكل مستخدم\n' +
        '• صف مشكلتك بالتفصيل عند فتح التذكرة\n' +
        '• سيتواصل معك فريق الدعم في أقرب وقت\n\n' +
        '⚠️ **تحذير:** عدم جدية الطلبات قد يُعرّضك للحظر'
      )
      .setColor(config.colors.primary)
      .setThumbnail(client.user.displayAvatarURL())
      .setFooter({ text: 'نظام التذاكر • ' + channel.guild.name })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_open_panel')
        .setLabel('فتح تذكرة')
        .setEmoji('🎫')
        .setStyle(ButtonStyle.Primary),
    );

    await channel.send({ embeds: [embed], components: [row] });
    console.log('✅ تم إرسال لوحة التذاكر');
  } catch (err) {
    console.error('❌ خطأ في إرسال لوحة التذاكر:', err);
  }
}
