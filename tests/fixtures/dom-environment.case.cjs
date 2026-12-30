test("the Jest DOM environment preserves isolated UTF-16 surrogates without crashing, like a browser", () => {
  const text = String.fromCharCode(0xdc00, 0xdc00);
  expect(() => {
    document.body.innerHTML = text;
  }).not.toThrow();
  expect(document.body.textContent).toBe(text);
});
