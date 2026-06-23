const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { createTicket } = require('../utils/ticketManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('تذكرة')
    .setDescription('افتح تذكرة دعم جديدة')
    .addStringOption(opt =>
      opt.setName('الموضوع')
         .setDescription('موضوع التذكرة')
         .setRequired(false)
    ),

  async execute(interaction) {
    const subject = interaction.options.getString('الموضوع') || 'دعم عام';
    await interaction.deferReply({ ephemeral: true });

    const result = await createTicket(interaction.guild, interaction.user, subject);
    if (result.error) {
      return interaction.editReply({ content: `❌ ${result.error}` });
    }
    await interaction.editReply({ content: `✅ تم فتح تذكرتك: ${result.channel}` });
  },
};
