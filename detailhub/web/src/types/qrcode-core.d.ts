declare module 'qrcode/lib/core/qrcode' {
  export function create(texto: string, op?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' }): { modules: { size: number; data: ArrayLike<number | boolean> } };
}
