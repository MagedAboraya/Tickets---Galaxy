const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('لوحة')
    .setDescription('أرسل لوحة فتح التذاكر في هذه القناة أو في قناة محددة')
    .addChannelOption(opt =>
      opt.setName('القناة').setDescription('القناة التي ستُرسل فيها اللوحة').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const channel = interaction.options.getChannel('القناة') || interaction.channel;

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
      .setThumbnail(interaction.guild.iconURL())
      .setFooter({ text: 'نظام التذاكر • ' + interaction.guild.name })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_open_panel')
        .setLabel('فتح تذكرة')
        .setEmoji('🎫')
        .setStyle(ButtonStyle.Primary),
    );

    await channel.send({ embeds: [embed], components: [row] });
    await interaction.reply({ content: `✅ تم إرسال لوحة التذاكر في ${channel}.`, ephemeral: true });
  },
};
