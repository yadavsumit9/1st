import { Fragment } from 'react';
import { BRAND_NAME, splitBrandText } from '../utils/brandName';

interface BrandTextProps {
  text: string;
}

/**
 * Renders customer-facing copy while isolating every occurrence of the official
 * brand name (`HappiMe`) with `text-transform: none` so surrounding uppercase,
 * lowercase, or capitalize styling never alters its exact H/M capitalisation.
 */
export function BrandText({ text }: BrandTextProps) {
  const segments = splitBrandText(text);

  return (
    <>
      {segments.map((segment, index) =>
        segment.isBrand ? (
          <span
            key={index}
            className="normal-case"
            style={{ textTransform: 'none' }}
          >
            {BRAND_NAME}
          </span>
        ) : (
          <Fragment key={index}>{segment.text}</Fragment>
        ),
      )}
    </>
  );
}
