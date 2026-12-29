//! The four quizzes, read once from `content/`.

use std::sync::LazyLock;

use crate::quiz::Quiz;

macro_rules! quizzes {
    ($($name:ident $at:literal $file:literal)*) => {
        $(pub static $name: LazyLock<Quiz> =
            LazyLock::new(|| Quiz::read($at, include_str!(concat!("../content/", $file))));)*
        /// Every quiz.
        pub fn all() -> impl Iterator<Item = &'static Quiz> {
            [$(&*$name),*].into_iter()
        }
    };
}

quizzes! {
    WHO "/who" "who.quiz"
    BOX "/box" "box.quiz"
    SIDE "/side" "side.quiz"
    INTERVIEW "/interview" "interview.quiz"
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::quiz::Sheet;

    /// Numbers that look random and are the same every time.
    fn sheets(quiz: &Quiz, many: u64) -> impl Iterator<Item = Sheet> {
        let length = quiz.questions.len();
        let mut state = 0x9E37_79B9_7F4A_7C15_u64;
        (0..many).map(move |_| {
            Sheet(
                (0..length)
                    .map(|_| {
                        state ^= state << 13;
                        state ^= state >> 7;
                        state ^= state << 17;
                        ((state >> 32) % 4) as u8
                    })
                    .collect(),
            )
        })
    }

    #[test]
    fn every_quiz_is_whole() {
        for quiz in all() {
            for question in &quiz.questions {
                assert!(!question.ask.is_empty(), "{}", question.place);
                assert_eq!(question.options.len(), 4, "{}", question.ask);
            }
            for result in &quiz.results {
                assert!(result.text.len() >= 2, "{}", result.name);
                for line in [result.line, result.good, result.bad, result.note] {
                    assert!(!line.is_empty(), "{}", result.name);
                }
            }
        }
    }

    /// Nobody gets the same as everybody else only because of how the points fell.
    #[test]
    fn a_random_sheet_comes_to_any_result() {
        const MANY: u64 = 20_000;
        let mut off = Vec::new();
        for quiz in all() {
            let mut came = vec![0_u64; quiz.results.len()];
            for sheet in sheets(quiz, MANY) {
                came[quiz.reading(&sheet).ranked[0].0] += 1;
            }
            for (result, came) in quiz.results.iter().zip(came) {
                let share = came as f64 * quiz.results.len() as f64 / MANY as f64;
                println!("{:<11} {:<10} {:.2}", quiz.at, result.id, share);
                if !(0.7..=1.4).contains(&share) {
                    off.push(format!("{} {} {share:.2}", quiz.at, result.id));
                }
            }
        }
        assert!(off.is_empty(), "{off:#?}");
    }
}
