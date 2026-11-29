(() => {
  'use strict';

  const config = window.CITIZENS_SUPABASE_CONFIG || {};
  const clients = new Map();
  const authStoragePrefix = 'citizens-bank-auth';
  const redirectUrl = `${window.location.origin}${window.location.pathname}`;

  function isConfigured() {
    return Boolean(
      window.supabase?.createClient &&
      typeof config.url === 'string' && /^https:\/\//.test(config.url) &&
      typeof config.anonKey === 'string' && config.anonKey.length > 20
    );
  }

  function clientFor(remember = true) {
    if (!isConfigured()) throw new Error('Supabase is not configured. Follow SUPABASE_SETUP.md.');
    const storageMode = remember ? 'remembered' : 'tab';
    if (clients.has(storageMode)) return clients.get(storageMode);
    const client = window.supabase.createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: remember ? window.localStorage : window.sessionStorage,
        storageKey: `${authStoragePrefix}-${storageMode}`
      }
    });
    client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        window.setTimeout(() => window.dispatchEvent(new CustomEvent('citizens:password-recovery', { detail: { client, session } })), 0);
      }
    });
    clients.set(storageMode, client);
    return client;
  }

  async function signUp({ email, password, fullName, username, remember = true }) {
    const client = clientFor(remember);
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, username },
        emailRedirectTo: redirectUrl
      }
    });
    return { client, data, error };
  }

  async function signIn({ email, password, remember = true }) {
    const client = clientFor(remember);
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    return { client, data, error };
  }

  async function restore() {
    for (const remember of [true, false]) {
      const client = clientFor(remember);
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      if (data.session) return { client, session: data.session };
    }
    return null;
  }

  async function sendPasswordReset(email) {
    const client = clientFor(true);
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl });
    return { client, error };
  }

  async function updatePassword(client, password) {
    const { data, error } = await client.auth.updateUser({ password });
    return { data, error };
  }

  async function signOut(client) {
    if (!client) return;
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
  }

  window.CitizensBankAuth = Object.freeze({
    isConfigured,
    clientFor,
    signUp,
    signIn,
    restore,
    sendPasswordReset,
    updatePassword,
    signOut
  });
})();
