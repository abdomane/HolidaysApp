// L'adresse ouverte par un e-mail de Supabase : invitation, ou mot de passe oublié.
import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {lireLien} from '../../src/sync/supabase/lien.js';

const JETONS = 'access_token=aaa.bbb-1.c_c&expires_in=3600&refresh_token=suite1&token_type=bearer';

test('une invitation et un mot de passe oublié donnent les jetons du lien', () => {
  for (const type of ['invite', 'recovery'])
    expect(lireLien(`#${JETONS}&type=${type}&sb=`)).toEqual({type, acces: 'aaa.bbb-1.c_c', suite: 'suite1'});
});

test('un lien direct donne son jeton, sans rien ouvrir', () => {
  for (const type of ['invite', 'recovery'])
    expect(lireLien(`#token_hash=5b1d974635f2&type=${type}`)).toEqual({type, jeton: '5b1d974635f2'});
});

test('les modèles d’e-mail à coller donnent des liens que l’application sait lire', () => {
  const html = readFileSync('docs/MODELES-EMAIL.md', 'utf8').match(/```html\n.*?```/gs);
  for (const [i, type] of ['invite', 'recovery'].entries()) {
    const liens = [...html[i].matchAll(/href="([^"]+)"/g)].map(m =>
      m[1].replace('{{ .RedirectTo }}', 'https://zahrati.app/').replace('{{ .TokenHash }}', 'abc123'),
    );
    expect(liens).toHaveLength(2); // en arabe, puis en français
    for (const l of liens) {
      expect(l).toMatch(/^https:\/\/zahrati\.app\/#/);
      expect(lireLien(new URL(l).hash)).toEqual({type, jeton: 'abc123'});
    }
  }
});

test('un lien déjà utilisé ou trop vieux est reconnu', () => {
  const refus = '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid&sb=';
  expect(lireLien(refus)).toEqual({perime: true});
});

test('tout le reste est ignoré', () => {
  for (const hash of [
    '',
    '#parent',
    '#famille=abc',
    `#${JETONS}`,
    `#${JETONS}&type=magiclink`,
    '#access_token=aaa&type=invite',
    '#token_hash=abc123',
    '#token_hash=abc123&type=email_change',
    '#token_hash=%3Cimg%3E&type=invite',
    '#access_token=a%0Ab&refresh_token=suite1&type=invite',
  ])
    expect(lireLien(hash)).toBeNull();
});
