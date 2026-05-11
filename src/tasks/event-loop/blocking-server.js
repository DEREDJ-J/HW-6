const fastify = require('fastify')({ logger: false });

// 1. GET /fast — возвращает ответ мгновенно.
// Если Event Loop не заблокирован, этот запрос обработается очень быстро.
fastify.get('/fast', async (request, reply) => {
    return { message: 'I am fast' };
});

// 2. GET /slow — Тяжёлая задача.
// ВАРИАНТ 1 (БЛОКИРУЮЩИЙ - ПЛОХОЙ):
/*
fastify.get('/slow', async (request, reply) => {
    let sum = 0;
    for (let i = 0; i < 5_000_000_000; i++) {
        sum += i;
    }
    return { result: sum };
});
*/

// ВАРИАНТ 2 (ИСПРАВЛЕННЫЙ С ЧАНКИРОВАНИЕМ):
fastify.get('/slow', async (request, reply) => {
    const target = 5_000_000_000;
    const chunkSize = 100_000_000; // Размер одного "куска" вычислений
    let current = 0;
    let sum = 0;

    console.log('Starting heavy computation (chunked)...');

    // Функция для выполнения одной порции вычислений
    async function runChunk() {
        return new Promise((resolve) => {
            // setImmediate переносит выполнение следующего чанка в фазу 'check'
            // следующей итерации Event Loop.
            setImmediate(() => {
                const end = Math.min(current + chunkSize, target);
                for (let i = current; i < end; i++) {
                    sum += i;
                }
                current = end;
                resolve();
            });
        });
    }

    // Выполняем чанки, пока не дойдем до цели
    while (current < target) {
        await runChunk();
    }

    console.log('Heavy computation finished');
    return { result: sum };
});

/**
 * КАК ЭТО РАБОТАЕТ И ПОЧЕМУ setImmediate ОСВОБОЖДАЕТ EVENT LOOP:
 *
 * 1. Чанкирование (Chunking): Мы разбиваем одну огромную задачу на много маленьких.
 * 2. setImmediate: Когда мы вызываем setImmediate, мы говорим Node.js: "Положи этот код
 *    в очередь фазы 'check' и верни управление в Event Loop".
 * 3. Между выполнением двух чанков Event Loop успевает сделать полный круг и проверить
 *    другие очереди, например, входящие HTTP-запросы для /fast.
 * 4. Результат: Сервер остается отзывчивым, хотя общая длительность выполнения /slow
 *    может немного увеличиться из-за накладных расходов на переключение контекста.
 */

fastify.listen({ port: 3000 }, (err, address) => {
    if (err) {
        console.error(err);
        process.exit(1);
    }
    console.log(`Server listening at ${address}`);
});
