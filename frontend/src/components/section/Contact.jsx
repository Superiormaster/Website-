// src/components/section/Contact.jsx

import { useState } from "react"
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MessageSquare,
  Send,
} from "lucide-react"
import RevealOnScroll from "../RevealOnScroll"
import API from "../../api";

export default function Contact() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    message: "",
  })

  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  async function submit(e) {
    e.preventDefault()
  
    setLoading(true)
    setSuccess(false)
  
    try {
      const res = await API.post(
        "/api/public/contact",
        form
      )
  
      if (res.data?.success) {
        setSuccess(true)
  
        setForm({
          name: "",
          email: "",
          message: "",
        })
      } else {
        throw new Error(
          res.data?.error || "Failed to send message"
        )
      }
  
    } catch (err) {
      console.error(
        "Contact submission error:",
        err.response?.data || err.message
      )
  
      alert(
        err.response?.data?.error ||
        "Oops, failed to send message. Please try again."
      )
  
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="relative min-h-screen overflow-hidden bg-gray-900 px-6 py-24 text-white sm:py-28">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />

      <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />

        <div className="relative mx-auto max-w-6xl">

          {/* Header */}
          <div className="mx-auto max-w-3xl text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-blue-400">
              <MessageSquare className="h-6 w-6" />
            </div>

            <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-blue-400">
              Get in touch
            </p>

            <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
              Let&apos;s build something
              <span className="block bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                meaningful together.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-gray-400 sm:text-lg">
              Have a question, partnership opportunity, advertising inquiry,
              or something you would like to discuss? Send us a message and
              our team will get back to you.
            </p>

          </div>


          {/* Contact area */}
          <div className="mt-16 grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">

            {/* Left information */}
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-xl sm:p-10">

              <p className="text-sm font-bold uppercase tracking-widest text-blue-400">
                Contact Superior Master
              </p>

              <h2 className="mt-4 text-2xl font-black sm:text-3xl">
                We&apos;d love to hear from you.
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-500 sm:text-base">
                Whether you want to work with us, advertise on our platforms,
                discuss a partnership, or simply have a question, we&apos;re
                open to hearing from you.
              </p>


              {/* Contact item */}
              <div className="mt-10 flex items-start gap-4">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                  <Mail className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-sm font-bold text-white">
                    Email
                  </p>

                  <a
                    href="mailto:ejeziepaschal@gmail.com"
                    className="mt-1 block text-sm text-gray-500 transition hover:text-blue-400"
                  >
                    ejeziepaschal@gmail.com
                  </a>
                </div>

              </div>


              {/* Contact item */}
              <div className="mt-6 flex items-start gap-4">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-sm font-bold text-white">
                    What we handle
                  </p>

                  <p className="mt-1 text-sm leading-6 text-gray-500">
                    Partnerships, advertising, collaborations and general
                    business inquiries.
                  </p>
                </div>

              </div>


              {/* Small CTA */}
              <div className="mt-10 rounded-2xl border border-white/5 bg-black/20 p-5">

                <p className="text-sm font-bold text-white">
                  Prefer email?
                </p>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  You can contact us directly and we&apos;ll respond as soon
                  as possible.
                </p>

                <a
                  href="mailto:ejeziepaschal@gmail.com"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-blue-400 transition hover:text-blue-300"
                >
                  Email us
                  <ArrowRight className="h-4 w-4" />
                </a>

              </div>

            </div>


            {/* Form */}
            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-xl sm:p-8 lg:p-10">

              <div className="mb-8">

                <p className="text-sm font-bold uppercase tracking-widest text-blue-400">
                  Send a message
                </p>

                <h2 className="mt-2 text-2xl font-black">
                  Tell us what you need.
                </h2>

              </div>


              <form
                onSubmit={submit}
                className="space-y-6"
              >

                {/* Name */}
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-semibold text-gray-300"
                  >
                    Your name
                  </label>

                  <input
                    value={form.name}
                    onChange={handleChange}
                    name="name"
                    type="text"
                    id="name"
                    placeholder="Enter your name"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-white placeholder:text-gray-600 outline-none transition focus:border-blue-500/60 focus:bg-blue-500/[0.04] focus:ring-4 focus:ring-blue-500/10"
                    required
                  />
                </div>


                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-gray-300"
                  >
                    Email address
                  </label>

                  <input
                    value={form.email}
                    onChange={handleChange}
                    id="email"
                    name="email"
                    type="email"
                    placeholder="example@gmail.com"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-white placeholder:text-gray-600 outline-none transition focus:border-blue-500/60 focus:bg-blue-500/[0.04] focus:ring-4 focus:ring-blue-500/10"
                    required
                  />
                </div>


                {/* Message */}
                <div>
                  <label
                    htmlFor="message"
                    className="mb-2 block text-sm font-semibold text-gray-300"
                  >
                    Message
                  </label>

                  <textarea
                    value={form.message}
                    onChange={handleChange}
                    id="message"
                    name="message"
                    rows={6}
                    placeholder="Tell us how we can help..."
                    className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-white placeholder:text-gray-600 outline-none transition focus:border-blue-500/60 focus:bg-blue-500/[0.04] focus:ring-4 focus:ring-blue-500/10"
                    required
                  />
                </div>


                {/* Success message */}
                {success && (
                  <div className="flex items-center gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm font-medium text-emerald-300">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    Your message has been sent successfully.
                  </div>
                )}


                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="group flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-4 text-sm font-bold text-white shadow-xl shadow-blue-950/30 transition hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-900/40 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  {loading ? (
                    "Sending..."
                  ) : (
                    <>
                      Send Message
                      <Send className="h-4 w-4 transition group-hover:translate-x-1" />
                    </>
                  )}
                </button>


                {/* Direct email */}
                <div className="relative py-2">

                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/10" />
                  </div>

                  <div className="relative flex justify-center">
                    <span className="bg-[#0d1117] px-4 text-xs font-semibold uppercase tracking-widest text-gray-600">
                      Or
                    </span>
                  </div>

                </div>

                <a
                  href="mailto:ejeziepaschal@gmail.com"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-6 py-4 text-sm font-bold text-gray-200 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
                >
                  <Mail className="h-4 w-4" />
                  Email directly
                </a>

              </form>

            </div>

          </div>

        </div>
    </section>
  )
}