/* Team sync settings for the GitHub Pages apps.
   Paste your Supabase project URL and publishable (anon) key between the quotes.
   Both are meant to be public: the rules in supabase/schema.sql decide who can
   read and write what. Leave them empty and the apps save on each phone only.
   The pages only let the app talk to https://<project>.supabase.co addresses
   (the Content-Security-Policy in index.html and manager.html). If you ever use a
   custom domain for Supabase, add it to connect-src there too.
   Never put the secret (service_role) key here. */
window.SPEC_SYNC = {
  url: '',
  key: ''
};
