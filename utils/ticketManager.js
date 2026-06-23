const {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
} = require('discord.js');
const { Ticket, Counter } = require('../models/Ticket');
const config = require('../config');

// ── الحصول على الرقم التالي للتذكرة ─────────────────────────────
async function getNextTicketNumber(guildId) {
  const counter = await Counter.findOneAndUpdate(
    { guildId },
    { $inc: { count: 1 } },
    { upsert: true, new: true }
  );
  return counter.count;
}

// ── إنشاء تذكرة جديدة ───────────────────────────────────────────
async function createTicket(guild, user, subject = 'دعم عام') {
  // التحقق من وجود تذكرة مفتوحة
  const existing = await Ticket.findOne({
    guildId: guild.id,
    userId: user.id,
    status: 'open',
  });
  if (existing) return { error: `لديك تذكرة مفتوحة بالفعل: <#${existing.channelId}>` };

  const num = await getNextTicketNumber(guild.id);
  const channelName = `تذكرة-${num}`;

  // إعداد الصلاحيات
  const permissionOverwrites = [
    {
      id: guild.roles.everyone,
      deny: [PermissionFlagsBits.ViewChannel],
    },
    {
      id: user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
      ],
    },
  ];

  // إضافة صلاحيات أدوار الدعم
  for (const roleId of config.supportRoles) {
    const role = guild.roles.cache.get(roleId);
    if (role) {
      permissionOverwrites.push({
        id: role.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AttachFiles,
          PermissionFlagsBits.ManageMessages,
        ],
      });
    }
  }

  // إضافة البوت نفسه
  permissionOverwrites.push({
    id: guild.members.me.id,
    allow: [
      PermissionFlagsBits.ViewChannel,
      PermissionFlagsBits.SendMessages,
      PermissionFlagsBits.ReadMessageHistory,
      PermissionFlagsBits.ManageChannels,
      PermissionFlagsBits.ManageMessages,
      PermissionFlagsBits.AttachFiles,
    ],
  });

  const channel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: config.ticketCategory,
    permissionOverwrites,
    topic: `تذكرة #${num} | ${user.tag} | الموضوع: ${subject}`,
  });

  // حفظ في قاعدة البيانات
  const ticket = await Ticket.create({
    guildId: guild.id,
    channelId: channel.id,
    userId: user.id,
    ticketNumber: num,
    subject,
  });

  // إرسال رسالة الترحيب
  const embed = new EmbedBuilder()
    .setTitle(`🎫 تذكرة #${num}`)
    .setDescription(
      `مرحباً ${user}،\nشكراً لتواصلك مع فريق الدعم.\n\n` +
      `**الموضوع:** ${subject}\n\n` +
      `سيقوم أحد أفراد الدعم بمساعدتك في أقرب وقت ممكن.\n` +
      `يرجى وصف مشكلتك بالتفصيل.`
    )
    .setColor(config.colors.primary)
    .setFooter({ text: `معرّف التذكرة: ${ticket._id}` })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_close')
      .setLabel('إغلاق التذكرة')
      .setEmoji('🔒')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId('ticket_claim')
      .setLabel('استلام التذكرة')
      .setEmoji('✋')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('ticket_transcript')
      .setLabel('نسخ المحادثة')
      .setEmoji('📋')
      .setStyle(ButtonStyle.Secondary),
  );

  await channel.send({ content: `${user} | <@&${guild.roles.everyone.id}>`, embeds: [embed], components: [row] });

  return { channel, ticket };
}

// ── إغلاق التذكرة ────────────────────────────────────────────────
async function closeTicket(channel, closedBy) {
  const ticket = await Ticket.findOne({ channelId: channel.id, status: 'open' });
  if (!ticket) return { error: 'هذه القناة ليست تذكرة مفتوحة.' };

  ticket.status = 'closed';
  ticket.closedAt = new Date();
  await ticket.save();

  // إزالة صلاحية المستخدم
  try {
    await channel.permissionOverwrites.edit(ticket.userId, {
      ViewChannel: false,
      SendMessages: false,
    });
  } catch (_) {}

  const embed = new EmbedBuilder()
    .setTitle('🔒 تم إغلاق التذكرة')
    .setDescription(`تم إغلاق هذه التذكرة بواسطة ${closedBy}.\n\nسيتم حذفها خلال **5 ثوانٍ**.`)
    .setColor(config.colors.danger)
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_reopen')
      .setLabel('إعادة فتح التذكرة')
      .setEmoji('🔓')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId('ticket_delete')
      .setLabel('حذف التذكرة')
      .setEmoji('🗑️')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId('ticket_transcript')
      .setLabel('نسخ المحادثة')
      .setEmoji('📋')
      .setStyle(ButtonStyle.Secondary),
  );

  await channel.send({ embeds: [embed], components: [row] });
  return { ticket };
}

// ── إعادة فتح التذكرة ────────────────────────────────────────────
async function reopenTicket(channel, reopenedBy) {
  const ticket = await Ticket.findOne({ channelId: channel.id, status: 'closed' });
  if (!ticket) return { error: 'هذه التذكرة ليست مغلقة.' };

  ticket.status = 'open';
  ticket.closedAt = null;
  await ticket.save();

  // إعادة صلاحيات المستخدم
  try {
    await channel.permissionOverwrites.edit(ticket.userId, {
      ViewChannel: true,
      SendMessages: true,
      ReadMessageHistory: true,
    });
  } catch (_) {}

  const embed = new EmbedBuilder()
    .setTitle('🔓 تم إعادة فتح التذكرة')
    .setDescription(`تم إعادة فتح هذه التذكرة بواسطة ${reopenedBy}.`)
    .setColor(config.colors.success)
    .setTimestamp();

  await channel.send({ embeds: [embed] });
  return { ticket };
}

// ── حذف التذكرة ──────────────────────────────────────────────────
async function deleteTicket(channel) {
  const ticket = await Ticket.findOne({ channelId: channel.id });
  if (!ticket) return { error: 'هذه القناة ليست تذكرة.' };

  ticket.status = 'deleted';
  await ticket.save();

  setTimeout(async () => {
    try { await channel.delete(); } catch (_) {}
  }, 3000);

  return { ticket };
}

// ── توليد نسخة المحادثة ───────────────────────────────────────────
async function generateTranscript(channel) {
  const messages = await channel.messages.fetch({ limit: 100 });
  const sorted = [...messages.values()].reverse();

  let html = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="UTF-8">
<title>نسخة المحادثة - ${channel.name}</title>
<style>
  body { font-family: 'Segoe UI', sans-serif; background: #36393f; color: #dcddde; padding: 20px; direction: rtl; }
  .message { display: flex; gap: 10px; margin: 8px 0; }
  .avatar { width: 40px; height: 40px; border-radius: 50%; background: #5865F2; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; flex-shrink: 0; }
  .content { flex: 1; }
  .username { font-weight: bold; color: #fff; }
  .timestamp { font-size: 11px; color: #72767d; margin-right: 8px; }
  .text { margin-top: 4px; }
  .bot-tag { background: #5865F2; color: white; font-size: 10px; padding: 1px 4px; border-radius: 3px; margin-right: 5px; }
</style>
</head>
<body>
<h2>📋 نسخة المحادثة: ${channel.name}</h2>
<hr style="border-color: #4f545c;">
`;

  for (const msg of sorted) {
    if (msg.author.bot && msg.embeds.length && !msg.content) continue;
    const tag = msg.author.bot ? '<span class="bot-tag">BOT</span>' : '';
    const time = msg.createdAt.toLocaleString('ar-EG');
    html += `
<div class="message">
  <div class="avatar">${msg.author.username[0].toUpperCase()}</div>
  <div class="content">
    <span class="username">${msg.author.tag}</span>${tag}
    <span class="timestamp">${time}</span>
    <div class="text">${msg.content || '[رسالة مضمّنة]'}</div>
  </div>
</div>`;
  }
  html += `</body></html>`;
  return html;
}

module.exports = { createTicket, closeTicket, reopenTicket, deleteTicket, generateTranscript };
