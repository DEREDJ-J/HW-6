console.log('1');

setTimeout(() => {
  console.log('9');
}, 0);

setTimeout(() => {
  console.log('10');
}, 0);

setImmediate(() => {
  console.log('11');
});

setImmediate(() => {
  console.log('12');
});

process.nextTick(() => {
  console.log('3');
});

Promise.resolve().then(() => {
  console.log('5');
});

process.nextTick(() => {
  console.log('4');
});

Promise.resolve().then(() => {
  console.log('6');
});

Promise.resolve().then(() => {
  process.nextTick(() => {
    console.log('8');
  });
  console.log('7');
});

console.log('2');
