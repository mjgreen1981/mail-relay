# mail-relay

A tiny static page that opens an email in Apple Mail on iPhone and iPad.

Link format: `https://<user>.github.io/mail-relay/#m=<Message-ID>&g=<Gmail web link>`

Everything after `#` stays in the browser and is never sent to the server. The page sends the browser to `message://<Message-ID>` so Safari hands it to Mail, and shows an "Open in Gmail instead" link as a fallback. No analytics, no cookies, nothing stored.
