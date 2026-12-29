const path = require('path');

require('dotenv').config({
    path: path.join(__dirname, '..', '.env')
});

const { provisionFirstAdmin } = require('../services/initialAdminProvisioning');

function readTerminalValue(prompt, mask = false) {
    if (!process.stdin.isTTY || !process.stdout.isTTY || typeof process.stdin.setRawMode !== 'function') {
        return Promise.reject(
            new Error('Run initial admin setup from an interactive terminal')
        );
    }

    process.stdout.write(prompt);
    process.stdin.setEncoding('utf8');
    process.stdin.setRawMode(true);
    process.stdin.resume();

    return new Promise((resolve, reject) => {
        let value = '';
        let finished = false;

        function finish() {
            if (finished) {
                return;
            }
            finished = true;
            process.stdin.removeListener('data', onData);
            process.stdin.setRawMode(false);
            process.stdin.pause();
            process.stdout.write('\n');
        }

        function onData(chunk) {
            for (const character of chunk) {
                if (character === '\u0003') {
                    finish();
                    reject(new Error('Initial admin setup cancelled'));
                    return;
                }
                if (character === '\r' || character === '\n') {
                    finish();
                    resolve(value);
                    return;
                }
                if (character === '\u007f' || character === '\b') {
                    const characters = Array.from(value);
                    if (characters.length > 0) {
                        characters.pop();
                        value = characters.join('');
                        process.stdout.write('\b \b');
                    }
                    continue;
                }
                if (character >= ' ') {
                    value += character;
                    process.stdout.write(mask ? '*' : character);
                }
            }
        }

        process.stdin.on('data', onData);
    });
}

async function main() {
    const email = await readTerminalValue('Initial admin email: ');
    const password = await readTerminalValue('Initial admin password: ', true);
    const admin = await provisionFirstAdmin({ email, password });
    console.log(`Initial admin account created for ${admin.email}.`);
}

if (require.main === module) {
    main().catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    });
}

module.exports = { readTerminalValue };
