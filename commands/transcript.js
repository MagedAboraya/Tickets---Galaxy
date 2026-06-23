const { SlashCommandBuilder, PermissionFlagsBits, AttachmentBuilder } = require('discord.js');
const { generateTranscript } = require('../utils/ticketManager');
const { Ticket } = require('../models/Ticket');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('نسخة')
    .setDescription('احصل على نسخة من محادثة التذكرة')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    const ticket = await Ticket.findOne({ channelId: interaction.channel.id });
    if (!ticket) return interaction.reply({ content: '❌ هذه القناة ليست تذكرة.', ephemeral: true });

    await interaction.deferReply({ ephemeral: true });
    try {
      const html = await generateTranscript(interaction.channel);
      const buffer = Buffer.from(html, 'utf-8');
      const file = new AttachmentBuilder(buffer, { name: `${interaction.channel.name}.html` });
      await interaction.editReply({ content: '📋 تم إنشاء نسخة المحادثة:', files: [file] });
    } catch (err) {
      console.error(err);
      await interaction.editReply({ content: '❌ فشل في إنشاء نسخة المحادثة.' });
    }
  },
};
