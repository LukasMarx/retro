import { isCardVisible } from './cards';
import { Card } from './model';

const card: Card = { id: 'k1', columnId: 'c1', text: 'Text', authorName: 'Alex', createdAt: 1 };

describe('isCardVisible', () => {
  it('shows every card while cards are not hidden', () => {
    expect(isCardVisible(card, [], false)).toBe(true);
  });

  it('shows only own cards while cards are hidden', () => {
    expect(isCardVisible(card, [], true)).toBe(false);
    expect(isCardVisible(card, ['k1'], true)).toBe(true);
  });
});
