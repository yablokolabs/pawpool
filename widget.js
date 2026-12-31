// PawPool listing add-on. One script tag and one element put the shared care fund on any pet listing:
//   <script type="module" src="widget.js"></script>
//   <pawpool-card name="Milo" species="dog" age="36" size="2" vacc="1" deworm="1" neuter="1" photos="4" waited="41"></pawpool-card>
// Add lang="ms" to show the card in Malay.
// It sends nothing anywhere: the forecast is worked out in the visitor's browser.
import { forecast, toRow, daysLeft, dailyCost, oneOffCare } from './engine.js?v=12';
import { translator } from './i18n.js?v=12';

const here = new URL('.', import.meta.url), home = new URL('index.html#pool', here).href;
let model; const load = () => (model ??= fetch(new URL('data/model.json', here)).then(r => { if (!r.ok) throw new Error('model ' + r.status); return r.json(); }));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FIELDS = ['name', 'species', 'age', 'gender', 'size', 'fur', 'vacc', 'deworm', 'neuter', 'health', 'qty', 'fee', 'photos', 'description', 'breed', 'kl'];
const CSS = `:host{display:block;font:15px/1.5 system-ui,sans-serif;color:#0f172a}.c{border:1px solid #cbd5e1;border-radius:14px;padding:16px 18px;background:#fff;max-width:480px;box-sizing:border-box}
b{font-weight:650}p{margin:0 0 12px}.n{font-size:22px;font-weight:700;display:block;color:#4f46e5}a{display:block;text-align:center;background:#4f46e5;color:#fff;text-decoration:none;font-weight:650;border-radius:10px;padding:11px}
a:focus-visible{outline:3px solid #b45309;outline-offset:2px}small{display:block;margin-top:10px;color:#475569}`;

export class PawPoolCard extends HTMLElement {
  static observedAttributes = [...FIELDS, 'waited', 'lang'];
  connectedCallback() { this.shadowRoot || this.attachShadow({ mode: 'open' }); this.draw(); }
  attributeChangedCallback() { if (this.shadowRoot) this.draw(); }
  async draw() {
    const pet = Object.fromEntries(FIELDS.filter(f => this.hasAttribute(f)).map(f => [f, this.getAttribute(f)]));
    const _ = translator(this.getAttribute('lang') || 'en'), waited = Math.max(0, Math.min(100, +this.getAttribute('waited') || 0)), name = esc(pet.name || _`This pet`);
    let M; try { M = await load(); } catch { this.shadowRoot.innerHTML = ''; return; }   // a listing must never break because of us
    const rate = dailyCost(pet), care = daysLeft(M, forecast(M, toRow(pet)), waited) * rate, vet = oneOffCare(pet).reduce((t, i) => t + i.rm, 0);
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="c"><p>${!waited ? _`${name} is new here.` : Math.round(waited) === 1 ? _`${name} has waited <b>1 day</b>.` : _`${name} has waited <b>${Math.round(waited)} days</b>.`} ${_`While pets like ${name} wait, food and care cost about`}</p>
      <span class="n">${_`RM${rate.toFixed(2)} a day`}</span><p>${care >= 1 ? (vet ? _`We expect about RM${Math.round(care)} more in care, and RM${vet} at the vet.` : _`We expect about RM${Math.round(care)} more in care.`) : (vet ? _`This pet has passed 100 days and is due for a review. It still needs RM${vet} of care at the vet.` : _`This pet has passed 100 days and is due for a review.`)} ${_`One shared pool covers this for every waiting pet.`}</p>
      <a href="${esc(this.getAttribute('href') || home)}">${_`Help fund the wait`}</a><small>${_`Your gift goes to the shared pool, not to one pet.`}</small></div>`;
  }
}
if (!customElements.get('pawpool-card')) customElements.define('pawpool-card', PawPoolCard);
