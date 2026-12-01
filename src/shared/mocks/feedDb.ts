import type { components } from '@/shared/api/schema';

export type Publication = components['schemas']['Publication'];
export type ReactionType = components['schemas']['ReactionType'];

export interface MockPublication {
  publication_id: string;
  goal_id: string;
  author_id: string;
  published_at: string;
  status: 'visible' | 'hidden';
  support: number;
  energy: number;
  my_reaction: ReactionType | null;
  expected_result: string;
}

const createPublication = (
  goalId: string,
  authorId: string,
  expectedResult: string,
): MockPublication => ({
  publication_id: crypto.randomUUID(),
  goal_id: goalId,
  author_id: authorId,
  published_at: new Date().toISOString(),
  status: 'visible',
  support: 0,
  energy: 0,
  my_reaction: null,
  expected_result: expectedResult,
});

let publications: MockPublication[] = [];

export const resetMockPublications = () => {
  publications = [];
};

export const getMockPublications = () => publications;

export const findMockPublication = (publicationId: string) =>
  publications.find((publication) => publication.publication_id === publicationId);

export const addMockPublication = (goalId: string, authorId: string, expectedResult: string) => {
  const publication = createPublication(goalId, authorId, expectedResult);
  publications = [publication, ...publications];
  return publication;
};

export const hideMockPublication = (publicationId: string, hidden: boolean) => {
  const publication = findMockPublication(publicationId);

  if (!publication) {
    return null;
  }

  publication.status = hidden ? 'hidden' : 'visible';
  return publication;
};

export const deleteMockPublication = (publicationId: string) => {
  const exists = Boolean(findMockPublication(publicationId));
  publications = publications.filter((publication) => publication.publication_id !== publicationId);
  return exists;
};

export const setMockReaction = (publicationId: string, reaction: ReactionType | null) => {
  const publication = findMockPublication(publicationId);

  if (!publication) {
    return null;
  }

  if (publication.my_reaction) {
    publication[publication.my_reaction] = Math.max(0, publication[publication.my_reaction] - 1);
  }

  publication.my_reaction = reaction;

  if (reaction) {
    publication[reaction] += 1;
  }

  return publication;
};

export const toPublication = (publication: MockPublication): Publication => ({
  publication_id: publication.publication_id,
  goal_id: publication.goal_id,
  status: publication.status,
  expected_result: publication.expected_result,
});
