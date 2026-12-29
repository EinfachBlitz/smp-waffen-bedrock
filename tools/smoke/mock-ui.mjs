// Nachbau von @minecraft/server-ui für die Stub-Tests
export const __forms = [];
export const __answers = []; // nächste Antworten für show()
export class ActionFormData {
  constructor() { this.b = []; __forms.push(this); }
  title(t) { this.t = t; return this; }
  body(t) { this.bd = t; return this; }
  button(t) { this.b.push(t); return this; }
  show() { return Promise.resolve(__answers.shift() ?? { canceled: true, cancelationReason: "UserClosed" }); }
}
export class ModalFormData {
  constructor() { this.f = []; __forms.push(this); }
  title(t) { this.t = t; return this; }
  dropdown(l, items, o) { this.f.push(["dropdown", l, items, o]); return this; }
  textField(l, ph, o) { this.f.push(["text", l, ph, o]); return this; }
  show() { return Promise.resolve(__answers.shift() ?? { canceled: true, cancelationReason: "UserClosed" }); }
}
