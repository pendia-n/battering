import {createAccountSession} from './session.mjs';
const account=createAccountSession({onUser(user){for(const link of document.querySelectorAll('[data-account-link]')){if(user){link.textContent='Signed in as '+user.username;link.href='https://balagan.live/account';link.title='Open your Balagan account';link.dataset.signedIn='true'}else{link.textContent=link.dataset.guestLabel||'Sign in';link.href='/auth/start?next='+encodeURIComponent(location.pathname+location.search);delete link.dataset.signedIn}}},onError(){for(const link of document.querySelectorAll('[data-account-link]'))link.textContent='Check sign-in again'}});
export const refreshAccount=()=>account.refresh();
account.start();
