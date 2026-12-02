import PagePlaceholder from '../components/common/PagePlaceholder';

function NotFoundPage() {
  return (
    <PagePlaceholder
      title="Page not found"
      description="The page you are looking for does not exist or has been moved."
      note="Check the address or head back to the home page."
    />
  );
}

export default NotFoundPage;
