const fastify = require('fastify')({ logger: false });

// GET / — возвращает { message: 'Server is running' }
fastify.get('/', async (request, reply) => {
    return { message: 'Server is running' };
});

// GET /health — возвращает { status: 'ok', uptime: <seconds> }
fastify.get('/health', async (request, reply) => {
    return {
        status: 'ok',
        uptime: process.uptime()
    };
});

// GET /time — возвращает { iso: <ISO string>, unix: <timestamp> }
fastify.get('/time', async (request, reply) => {
    const now = new Date();
    return {
        iso: now.toISOString(),
        unix: Math.floor(now.getTime() / 1000)
    };
});

const start = async () => {
    try {
        await fastify.listen({ port: 3000, host: '0.0.0.0' });
        console.log('Server listening at http://localhost:3000');
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};

// Graceful shutdown
const signals = ['SIGINT', 'SIGTERM'];
for (const signal of signals) {
    process.on(signal, async () => {
        console.log(`\nReceived ${signal}. Server is closing...`);
        try {
            await fastify.close();
            console.log('Server closed.');
            process.exit(0);
        } catch (err) {
            console.error('Error during server closure:', err);
            process.exit(1);
        }
    });
}

start();
