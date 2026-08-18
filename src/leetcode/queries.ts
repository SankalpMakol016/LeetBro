export const PROBLEMSET_QUESTION_LIST_QUERY = `
query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
  problemsetQuestionList: questionList(categorySlug: $categorySlug, limit: $limit, skip: $skip, filters: $filters) {
    total: totalNum
    questions: data {
      acRate
      difficulty
      frontendQuestionId: questionFrontendId
      isFavor
      paidOnly: isPaidOnly
      status
      title
      titleSlug
      topicTags {
        name
        id
        slug
      }
      hasSolution
      hasVideoSolution
    }
  }
}`;

export const QUESTION_DETAIL_QUERY = `
query questionData($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    questionId
    questionFrontendId
    title
    titleSlug
    difficulty
    content
    isPaidOnly
    stats
    codeSnippets {
      lang
      langSlug
      code
    }
    topicTags {
      name
      id
      slug
    }
    hints
    exampleTestcases
  }
}`;

export const USER_STATUS_QUERY = `
query userStatus {
  userStatus {
    isSignedIn
    username
  }
}`;

export interface ProblemListVariables {
  categorySlug: string;
  limit: number;
  skip: number;
  filters: Record<string, unknown>;
}

export interface QuestionDetailVariables {
  titleSlug: string;
}