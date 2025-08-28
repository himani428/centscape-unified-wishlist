// export function formatCurrency(n:number){
// return `$${n.toFixed(2)}`;
// }

export const formatCurrency = (n: number, currency = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n);
