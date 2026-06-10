require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');
const { 
    joinVoiceChannel, 
    createAudioPlayer, 
    createAudioResource, 
    AudioPlayerStatus,
    VoiceConnectionStatus,
    StreamType 
} = require('@discordjs/voice');
const path = require('path');
const fs = require('fs'); 

const { runGeminiPro, runGeminiRoast } = require('./gemini');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates 
    ]
});

// FIX 1: Use 'ready' instead of 'clientReady' for discord.js v14
client.once('clientReady', () => {
    console.log(`Don Sicilian is online: ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // --- VOICE LOGIC ---
    if (message.content.trim().toLowerCase() === '?test') {
        const voiceChannel = message.member?.voice.channel;
        if (!voiceChannel) return message.reply('trebuie sa fii pe voiceeeeee');

        try {
            const connection = joinVoiceChannel({
                channelId: voiceChannel.id,
                guildId: voiceChannel.guild.id,
                adapterCreator: voiceChannel.guild.voiceAdapterCreator,
            });

            // Log every state change for debugging
            connection.on('stateChange', (oldState, newState) => {
                console.log(`Voice connection: ${oldState.status} -> ${newState.status}`);
            });

            await new Promise((resolve, reject) => {
                if (connection.state.status === VoiceConnectionStatus.Ready) {
                    return resolve();
                }
                const timeout = setTimeout(() => reject(new Error('Voice connection timed out')), 15000);
                connection.once(VoiceConnectionStatus.Ready, () => {
                    clearTimeout(timeout);
                    resolve();
                });
                connection.once(VoiceConnectionStatus.Disconnected, () => {
                    clearTimeout(timeout);
                    reject(new Error('Voice connection disconnected'));
                });
                connection.once(VoiceConnectionStatus.Destroyed, () => {
                    clearTimeout(timeout);
                    reject(new Error('Voice connection destroyed'));
                });
            });

            const filePath = path.resolve('./random/akky.wav');
            if (!fs.existsSync(filePath)) {
                return message.reply('nu gasesc fisierul!');
            }

            message.channel.send('CUM FACE UN CALUGAR INDIAN?????');

            const player = createAudioPlayer();
            // FIX 3: Remove StreamType.Arbitrary so ffmpeg can transcode .wav → Opus for Discord
            const resource = createAudioResource(filePath);
            
            player.play(resource);
            connection.subscribe(player);

            player.on('error', err => console.error('Player Error:', err));

            // Optional: disconnect after audio finishes
            player.on(AudioPlayerStatus.Idle, () => {
                connection.destroy();
            });

        } catch (error) {
            console.error('Voice error:', error);
            message.reply('Nu am putut intra pe voice');
        }
        return; 
    }

    // --- AI LOGIC ---
    const isBotPinged = message.mentions.users.has(client.user.id);
    const isStandardChannel = message.channel.id === process.env.STANDARD_CHANNEL_ID;
    const isRoastChannel = message.channel.id === process.env.ROAST_CHANNEL_ID;

    if (isStandardChannel || isRoastChannel || isBotPinged) {
        let userPrompt = message.content.replace(/<@!?\d+>/g, '').trim();
        if (!userPrompt) return;

        try {
            await message.channel.sendTyping();
            const reply = isRoastChannel
                ? await runGeminiRoast(message.author.id, userPrompt)
                : await runGeminiPro(message.author.id, userPrompt);
            
            const chunks = reply.match(/[\s\S]{1,2000}/g) || [reply];
            for (const chunk of chunks) await message.reply(chunk);
        } catch (error) {
            console.error("AI Error:", error);
            message.reply("nu merge");
        }
    }
});

client.login(process.env.DISCORD_TOKEN);