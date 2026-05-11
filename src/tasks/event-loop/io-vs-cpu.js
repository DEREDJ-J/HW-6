const fs = require('fs').promises;
const path = require('path');

async function setupFiles() {
    const dir = path.join(__dirname, 'temp_files');
    if (!(require('fs').existsSync(dir))) {
        require('fs').mkdirSync(dir);
    }
    const content = Buffer.alloc(1024, 'a'); // 1KB of data
    for (let i = 0; i < 10; i++) {
        await fs.writeFile(path.join(dir, `test_${i}.txt`), content);
    }
}

function cpuBoundTask() {
    console.log('\n--- Starting CPU-bound task ---');
    console.time('CPU-bound time');
    let sum = 0;
    for (let i = 0; i < 1_000_000_000; i++) {
        sum += i;
    }
    console.timeEnd('CPU-bound time');
    console.log('CPU Task finished');
}

async function ioBoundTask() {
    console.log('\n--- Starting I/O-bound task ---');
    const dir = path.join(__dirname, 'temp_files');
    const files = Array.from({ length: 10 }, (_, i) => path.join(dir, `test_${i}.txt`));

    console.time('I/O-bound time');
    await Promise.all(files.map(file => fs.readFile(file)));
    console.timeEnd('I/O-bound time');
    console.log('I/O Task finished');
}

async function run() {
    await setupFiles();

    // Demonstrate blocking of Event Loop
    console.log('Scheduling setTimeout for 100ms...');
    const start = Date.now();
    setTimeout(() => {
        const end = Date.now();
        console.log(`\n[Timer] I should fire in 100ms. Actually fired after ${end - start}ms`);
    }, 100);

    // CPU-bound task will block the thread
    cpuBoundTask();

    // I/O-bound task will use libuv threads or OS async I/O
    await ioBoundTask();

    /*
    ОБЪЯСНЕНИЕ:
    1. CPU-bound задачи (цикл до 1 млрд) выполняются полностью в основном потоке выполнения Node.js.
       Пока этот цикл не завершится, Event Loop "заморожен" и не может обрабатывать другие события,
       включая истекшие таймеры. Именно поэтому setTimeout(..., 100) сработает только ПОСЛЕ CPU-задачи,
       даже если 100мс уже давно прошли.

    2. I/O-bound задачи (чтение файлов) делегируются пулу потоков libuv (в случае файловой системы)
       или самой ОС. Основной поток Node.js освобождается сразу после инициации чтения и может
       заниматься другими делами. Когда чтение завершено, результат попадает в очередь макрозадач
       Event Loop и обрабатывается при первой возможности.
    */
}

run().catch(console.error);
