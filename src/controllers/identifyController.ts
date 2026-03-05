import { Request, Response } from "express";
import prisma from "../prisma/client";

export async function identifyContact(req: Request, res: Response) {
  const { email, phoneNumber } = req.body;

  // Validation: At least one identifier must be provided
  if (!email && !phoneNumber) {
    return res.status(400).json({
      error: "At least one of email or phoneNumber is required",
    });
  }

  try {
    // Step 1: Find all contacts matching email OR phoneNumber
    const orConditions: object[] = [];
    if (email) orConditions.push({ email });
    if (phoneNumber) orConditions.push({ phoneNumber });

    const matchingContacts = await prisma.contact.findMany({
      where: {
        deletedAt: null,
        OR: orConditions,
      },
      orderBy: { createdAt: "asc" },
    });

    // Step 2: No matching contacts found - create new primary contact
    if (matchingContacts.length === 0) {
      const newContact = await prisma.contact.create({
        data: {
          email: email || null,
          phoneNumber: phoneNumber || null,
          linkPrecedence: "primary",
        },
      });

      return res.status(200).json({
        contact: {
          primaryContatctId: newContact.id,
          emails: newContact.email ? [newContact.email] : [],
          phoneNumbers: newContact.phoneNumber
            ? [newContact.phoneNumber]
            : [],
          secondaryContactIds: [],
        },
      });
    }

    // Step 3: Collect all primary contact IDs
    // If a match is secondary, we need to find its primary
    const primaryIds = new Set<number>();

    for (const contact of matchingContacts) {
      if (contact.linkPrecedence === "primary") {
        primaryIds.add(contact.id);
      } else if (contact.linkedId) {
        primaryIds.add(contact.linkedId);
      }
    }

    // Step 4: Fetch all primary contacts
    let primaries = await prisma.contact.findMany({
      where: {
        id: { in: Array.from(primaryIds) },
        deletedAt: null,
      },
      orderBy: { createdAt: "asc" },
    });

    // Step 5: Handle multiple primaries - demote newer ones
    const truePrimary = primaries[0]; // Oldest is the real primary
    const demotedPrimaries = primaries.slice(1);

    if (demotedPrimaries.length > 0) {
      // Demote newer primaries to secondary
      await prisma.contact.updateMany({
        where: { id: { in: demotedPrimaries.map((p: typeof primaries[0]) => p.id) } },
        data: {
          linkPrecedence: "secondary",
          linkedId: truePrimary.id,
          updatedAt: new Date(),
        },
      });

      // Re-link secondaries of demoted primaries to the true primary
      await prisma.contact.updateMany({
        where: {
          linkedId: { in: demotedPrimaries.map((p: typeof primaries[0]) => p.id) },
          deletedAt: null,
        },
        data: {
          linkedId: truePrimary.id,
          updatedAt: new Date(),
        },
      });
    }

    // Step 6: Check if incoming request contains new information
    const allLinkedContacts = await prisma.contact.findMany({
      where: {
        deletedAt: null,
        OR: [{ id: truePrimary.id }, { linkedId: truePrimary.id }],
      },
    });

    const existingEmails = new Set(
      allLinkedContacts.map((c: typeof allLinkedContacts[0]) => c.email).filter(Boolean)
    );
    const existingPhones = new Set(
      allLinkedContacts.map((c: typeof allLinkedContacts[0]) => c.phoneNumber).filter(Boolean)
    );

    const isNewEmail = email && !existingEmails.has(email);
    const isNewPhone = phoneNumber && !existingPhones.has(phoneNumber);

    // Create secondary contact only if there's genuinely new information
    if (isNewEmail || isNewPhone) {
      await prisma.contact.create({
        data: {
          email: email || null,
          phoneNumber: phoneNumber || null,
          linkedId: truePrimary.id,
          linkPrecedence: "secondary",
        },
      });
    }

    // Step 7: Build the final response
    const finalContacts = await prisma.contact.findMany({
      where: {
        deletedAt: null,
        OR: [{ id: truePrimary.id }, { linkedId: truePrimary.id }],
      },
      orderBy: { createdAt: "asc" },
    });

    const primary = finalContacts.find(
      (c: typeof finalContacts[0]) => c.linkPrecedence === "primary"
    )!;
    const secondaries = finalContacts.filter(
      (c: typeof finalContacts[0]) => c.linkPrecedence === "secondary"
    );

    // Build deduplicated arrays - primary's values come first
    const emails = [
      ...(primary.email ? [primary.email] : []),
      ...secondaries
        .map((c: typeof secondaries[0]) => c.email)
        .filter((e: string | null | undefined): e is string => !!e),
    ].filter((value: string, index: number, self: string[]) => self.indexOf(value) === index);

    const phoneNumbers = [
      ...(primary.phoneNumber ? [primary.phoneNumber] : []),
      ...secondaries
        .map((c: typeof secondaries[0]) => c.phoneNumber)
        .filter((p: string | null | undefined): p is string => !!p),
    ].filter((value: string, index: number, self: string[]) => self.indexOf(value) === index);

    return res.status(200).json({
      contact: {
        primaryContatctId: primary.id,
        emails,
        phoneNumbers,
        secondaryContactIds: secondaries.map((c: typeof secondaries[0]) => c.id),
      },
    });
  } catch (error) {
    console.error("Error in identifyContact:", error);
    return res.status(500).json({
      error: "Internal server error",
    });
  }
}
