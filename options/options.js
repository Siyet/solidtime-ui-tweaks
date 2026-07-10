function normalizeOrigin(value) {
    try {
        const url = new URL(value);
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
        return url.origin;
    } catch {
        return null;
    }
}

async function getHosts() {
    const { extraHosts = [] } = await chrome.storage.sync.get({ extraHosts: [] });
    return extraHosts;
}

async function renderHosts() {
    const hosts = await getHosts();
    const list = document.getElementById('host-list');
    list.innerHTML = '';
    if (!hosts.length) {
        const li = document.createElement('li');
        li.textContent = 'No self-hosted instances added.';
        li.style.opacity = '0.6';
        list.appendChild(li);
        return;
    }
    hosts.forEach((host) => {
        const li = document.createElement('li');
        const label = document.createElement('span');
        label.textContent = host;
        const remove = document.createElement('button');
        remove.textContent = 'Remove';
        remove.addEventListener('click', () => removeHost(host));
        li.append(label, remove);
        list.appendChild(li);
    });
}

async function addHost() {
    const input = document.getElementById('host-input');
    const origin = normalizeOrigin(input.value.trim());
    if (!origin) {
        alert('Enter a full origin, e.g. https://time.example.com');
        return;
    }
    const granted = await chrome.permissions.request({ origins: [origin + '/*'] });
    if (!granted) return;
    const hosts = await getHosts();
    if (!hosts.includes(origin)) hosts.push(origin);
    await chrome.storage.sync.set({ extraHosts: hosts });
    input.value = '';
    renderHosts();
}

async function removeHost(host) {
    const hosts = (await getHosts()).filter((h) => h !== host);
    await chrome.storage.sync.set({ extraHosts: hosts });
    try {
        await chrome.permissions.remove({ origins: [host + '/*'] });
    } catch {
        /* ignore */
    }
    renderHosts();
}

async function loadToken() {
    const { apiToken = '' } = await chrome.storage.local.get({ apiToken: '' });
    document.getElementById('token-status').textContent = apiToken
        ? 'A token is saved.'
        : 'No token saved (using session auth).';
}

async function saveToken() {
    const input = document.getElementById('token-input');
    await chrome.storage.local.set({ apiToken: input.value.trim() });
    input.value = '';
    loadToken();
}

async function clearToken() {
    await chrome.storage.local.set({ apiToken: '' });
    loadToken();
}

document.getElementById('host-add').addEventListener('click', addHost);
document.getElementById('token-save').addEventListener('click', saveToken);
document.getElementById('token-clear').addEventListener('click', clearToken);

renderHosts();
loadToken();
