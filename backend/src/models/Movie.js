import mongoose from 'mongoose';

const movieSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  genre: [{
    type: String,
    required: true,
    enum: ['Action', 'Comedy', 'Drama', 'Horror', 'Romance', 'Sci-Fi', 'Thriller', 'Documentary']
  }],
  status: {
    type: String,
    enum: ['now_showing', 'upcoming', 'completed'],
    default: 'upcoming'
  },
  releaseDate: {
    type: Date,
    required: [true, 'Release date is required']
  },
  duration: {
    type: Number,
    required: [true, 'Duration in minutes is required'],
    min: [1, 'Duration must be positive']
  },
  rating: {
    type: Number,
    min: 0,
    max: 10,
    default: 0
  },
  cast: [{
    actor: { type: String, required: true },
    role: String,
    isMain: { type: Boolean, default: false }
  }],
  director: {
    type: String,
    required: [true, 'Director is required']
  },
  poster: {
    type: String, // URL to poster image
    required: [true, 'Poster image URL is required']
  },
  trailer: String, // URL to trailer
  isPublished: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

movieSchema.index({ title: 'text', genre: 'text' });
movieSchema.index({ status: 1, releaseDate: -1 });

const Movie = mongoose.model('Movie', movieSchema);
export default Movie;