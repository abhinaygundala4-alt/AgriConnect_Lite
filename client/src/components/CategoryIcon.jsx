import { Wheat, Carrot, Apple, Bean, Leaf } from 'lucide-react';

export function CategoryIcon({ category, size = 16 }) {
  switch (category) {
    case 'grain':
      return <Wheat size={size} />;
    case 'vegetable':
      return <Carrot size={size} />;
    case 'fruit':
      return <Apple size={size} />;
    case 'pulse':
      return <Bean size={size} />;
    default:
      return <Leaf size={size} />;
  }
}
