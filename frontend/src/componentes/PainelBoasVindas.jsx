export default function PainelBoasVindas({ titulo, children }) {
  return (
    <section className="hidden md:flex flex-col justify-center bg-primaria text-white p-12">
      <p className="text-3xl font-extrabold">🐾 Hospetagem</p>
      <h1 className="text-4xl lg:text-5xl font-extrabold mt-8 leading-tight">{titulo}</h1>
      {children}
    </section>
  )
}
