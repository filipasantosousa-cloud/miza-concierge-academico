/* Miza · ponto de entrada da página */
import { mountMiza } from "./miza/ui/widget.js";
import { mountEvalPanel } from "./miza/ui/eval-panel.js";

const about = document.getElementById("about");
const openAbout = () => about.showModal();
document.getElementById("open-about").addEventListener("click", openAbout);
about.addEventListener("click", (e) => {
  if (e.target.closest("[data-close]") || e.target === about) about.close();
});

const miza = mountMiza(document.getElementById("chat"), { onAbout: openAbout });
const evalBtn2 = document.getElementById("open-eval-2");
evalBtn2.addEventListener("click", () => about.close());
mountEvalPanel(miza, [document.getElementById("open-eval"), evalBtn2]);

// Em computador, o cursor fica pronto no campo de texto
if (window.matchMedia("(min-width: 900px)").matches) miza.focus();
