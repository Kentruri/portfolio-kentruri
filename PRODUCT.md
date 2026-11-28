# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React, required by Kevin. Delegated details (Kevin left them open): Vite, React and TypeScript as a static single page; Tailwind CSS v4; GSAP ScrollTrigger with Lenis for scroll storytelling; React Three Fiber for WebGL. Deploy target is not decided yet; Kevin already deploys other personal work on Vercel.

## Users

Two audiences, one contact action (confirmed 2026-11-27):

- Recruiters, hiring managers and tech leads at remote-first companies (Canada, USA, Europe) evaluating a senior full stack developer or technical lead. Recruiters scan fast; tech leads look for stack depth, decisions and results.
- Founders and companies that would hire Kevin for a project (freelance) to build or scale a web product.

They arrive from LinkedIn, the CV, GitHub or a shared link, on desktop and on phones.

## Product Purpose

A personal portfolio for Kevin Steven Trujillo Riascos (Kevin Trujillo, handle Kentruri) that shows who he is, what he builds, the experience and certifications behind it, and his projects, and gets the visitor to contact him or take his CV. Success: a visitor understands his level within seconds and writes to him.

## Positioning

Senior full stack developer and technical lead with 5 years of experience, from Cali, Colombia, working remotely with clients in the USA, Canada and Germany. React, Laravel, Django, serverless on AWS and AI/RAG systems. What only he can claim, all from his CV:

- Technical lead on the Start Campus project (React and Laravel), owning architecture of new epics and the DevOps pipelines (Laravel Forge with Nginx, Netlify).
- Helped cut the Start Campus AWS costs by about 50%: removed unneeded instances, moved cold storage to S3 Glacier, added VPC endpoints for S3 and DynamoDB to avoid NAT Gateway data charges, set CloudWatch Logs retention, covered EC2 and Lambda with Savings Plans.
- Event-driven architecture for Cartmojo (Vue and Laravel): replaced Shopify polling with event workflows, cutting AWS SQS and SNS costs.
- Chatbot ecosystem on LangChain and LangSmith supporting multiple LLMs, serverless on DynamoDB.
- Kushki payment gateway: dynamic micro-frontend URL resolution on DynamoDB, removing manual configuration.
- Serverless RAG chatbot (Python, AWS Lambda) with FAISS and Pinecone vector search.
- Internal UI library similar to shadcn, on Lerna monorepos and Web Components (Retalapp).
- Ships features daily with Claude Code, building custom agents and skills and reviewing every AI-written change.

## Operating Context

Experience: Cloudnonic (Canada, remote), Senior Full Stack Developer, April 2023 to present. Devsu (USA, remote), Mid-Level Full Stack Developer, January 2022 to April 2023. Retalapp (Colombia), Software developer, August 2021 to January 2022. Education: Ingeniería de Sistemas, Universidad del Valle, Cali. Languages: Spanish native, English B2.

## Capabilities and Constraints

- Bilingual Spanish and English: the browser language picks the default, with a visible ES/EN switch.
- Public contact channels: the CV email (trujilloriascoskevinsteven@gmail.com, copy button and mailto), LinkedIn (linkedin.com/in/kentruri), GitHub (github.com/Kentruri) and a downloadable CV PDF. No phone number or WhatsApp on the site.
- Projects: the section structure ships now; Kevin will choose the projects later. Until then, slots are clearly marked as pending.
- Kevin's avatar is a cartoon bust of him (Artlist free tier, GPT Image 2.6 from his photos, eyes reduced by hand at his request), animated live in the browser by a WebGL face rig: it follows the cursor, blinks, reacts to sections and travels with the thread. No paid tool was used; any paid generation (Higgsfield or similar) is priced for Kevin before anything is made.
- Must stay fast and usable on phones; heavy WebGL and video have to degrade gracefully.

## Brand Commitments

- Name: Kevin Trujillo (full name Kevin Steven Trujillo Riascos); handle Kentruri.
- Plain punctuation in every visible string: no em dashes, en dashes, curly quotes, ellipsis characters, arrows or middle dots. Kevin reads them as AI-written.
- Direct, specific voice. No filler claims, no invented numbers.

## Evidence on Hand

- CV 2026 PDF: /Users/cloudnonic/Downloads/cv/KevinStevenTrujillo CV 2026 .pdf (source of every claim above).
- LinkedIn About text and headline: "Full Stack Developer | AWS Certified | React, Laravel, Python | Serverless & AI/RAG Systems".
- Certifications (Credly, public): AWS Certified Developer Associate DVA-C02 (issued 2026-08-07, valid to 2029-08-07, credly.com/badges/89d19043-99ea-4cf2-a171-fa975651d094); AWS Certified AI Practitioner AIF-C01 (2026-09-30 to 2029-09-30, credly.com/badges/a7769c5f-3c8f-4ef2-b68c-5884136a21c3); Microsoft Certified Azure Fundamentals AZ-900 (2022-11-29, credly.com/badges/4e061d5f-52c4-4c10-9a50-c88e0eb0b64d); Scrum Foundation Professional Certificate SFPC, CertiProf (2020-08-02, credly.com/badges/eb8e2ad1-b76b-4920-840b-df8b525c2fa6); AI for Everyone diploma, Universidad del Valle (no public link).
- Courses with badges (not on the CV, from his evidence page): Claude Code in Action, Claude Academy, 2026-11-19 (academy.claude.com/badges/b97a40f4-e026-48e1-af9c-dd7f49fb57cb); Builders Guide to the AI SDK, Vercel Academy (vercel.com/academy/ai-sdk/certificate/ByMLq7qIpUyfBdoSAEVmdmYo).
- Photo: his GitHub avatar, the same picture as LinkedIn (Kevin at a laptop in a coworking space), 460 px square.
- Absent, never to be fabricated: testimonials or recommendations, client logos, project screenshots, usage numbers beyond the CV.

## Product Principles

1. Prove with specifics: every claim names the system, the stack or the result from the CV.
2. The site is part of the proof: its interaction quality is evidence of frontend craft, so it must be fast, smooth and correct.
3. Two reading speeds: a recruiter gets the level in seconds; a tech lead can dig into decisions and stack.
4. Honest by default: pending content is marked as pending, never filled with invented work.

## Accessibility & Inclusion

WCAG AA contrast, full keyboard use, visible focus, and `prefers-reduced-motion` respected: scroll-driven and WebGL motion must collapse to a calm static version.
