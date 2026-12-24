/** Prints a fresh PASS_PRIVATE_KEY. The public half is derived from it. */
const pair = await crypto.subtle.generateKey(
  { name: 'RSA-PSS', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-384' },
  true,
  ['sign', 'verify'],
)
const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
process.stdout.write(Buffer.from(JSON.stringify(jwk)).toString('base64url'))
