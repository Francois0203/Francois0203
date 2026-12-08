import Button from '../Button';
import useCvDownload from '../../hooks/useCvDownload';

const DownloadIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 3v10M5.5 9 10 13.5 14.5 9M4 16.5h12" />
  </svg>
);

// Downloads the CV. A ring fills while the PDF is built, then it ticks or shows a cross.
const CvButton = ({ data, size = 'md', variant = 'primary', className }) => {
  const cv = useCvDownload(data);
  return (
    <Button variant={variant} size={size} ring pop icon={<DownloadIcon />} status={cv.status} disabled={!cv.ready} onPointerEnter={cv.warm} onFocus={cv.warm} onClick={() => { cv.run(); }} className={className}>
      {cv.label}
    </Button>
  );
};

export default CvButton;
