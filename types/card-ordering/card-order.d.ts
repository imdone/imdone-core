export function numericOrder(card: any): number;
export function compareCardOrder(left: any, right: any): 0 | 1 | -1;
export const DEFAULT_CARD_SORT: {
    asc: (card: any) => any;
}[];
