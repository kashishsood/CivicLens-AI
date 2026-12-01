from app.ai.embeddings import compute_cosine_similarity, compute_phash_distance


def test_cosine_similarity_identical():
    vec1 = [0.5, 0.5, 0.5, 0.5]
    vec2 = [0.5, 0.5, 0.5, 0.5]
    sim = compute_cosine_similarity(vec1, vec2)
    assert abs(sim - 1.0) < 1e-4


def test_cosine_similarity_orthogonal():
    vec1 = [1.0, 0.0]
    vec2 = [0.0, 1.0]
    sim = compute_cosine_similarity(vec1, vec2)
    assert abs(sim - 0.0) < 1e-4


def test_phash_distance():
    h1 = "ffffffffffffffff"
    h2 = "ffffffffffffffff"
    dist = compute_phash_distance(h1, h2)
    assert dist == 0
