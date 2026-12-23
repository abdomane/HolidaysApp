/* Le contraste entre une couleur (#RRVVBB) et le blanc, de 1 à 21. Il faut 4,5 pour lire du texte sans effort. */
export function contraste(hex) {
  const [r, v, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * v + 0.0722 * b + 0.05);
}
