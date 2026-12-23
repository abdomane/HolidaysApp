// L'adresse ouverte par un e-mail de Supabase : invitation, ou mot de passe oublié.
import {expect, test} from '@playwright/test';
import {lireLien} from '../../src/sync/supabase/lien.js';

const JETONS = 'access_token=aaa.bbb-1.c_c&expires_in=3600&refresh_token=suite1&token_type=bearer';

test('une invitation et un mot de passe oublié donnent les jetons du lien', () => {
  for (const type of ['invite', 'recovery'])
    expect(lireLien(`#${JETONS}&type=${type}&sb=`)).toEqual({type, acces: 'aaa.bbb-1.c_c', suite: 'suite1'});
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
    '#access_token=a%0Ab&refresh_token=suite1&type=invite',
  ])
    expect(lireLien(hash)).toBeNull();
});
