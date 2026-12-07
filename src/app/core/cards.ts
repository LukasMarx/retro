import { Card } from './model';

export const isCardVisible = (card: Card, ownCardIds: string[], cardsHidden: boolean): boolean =>
  !cardsHidden || ownCardIds.includes(card.id);
