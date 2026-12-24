export default function ComingSoon({ name, step }) {
  return (
    <>
      <h1>{name}</h1>
      <p className="lead">{step ? `This page is built in step ${step}.` : 'There is nothing at this address.'}</p>
    </>
  );
}
