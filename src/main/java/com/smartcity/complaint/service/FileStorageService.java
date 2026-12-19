package com.smartcity.complaint.service;

import com.smartcity.complaint.exception.BadRequestException;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final long MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of("image/jpeg", "image/png");

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    private Path uploadPath;

    @PostConstruct
    void init() throws IOException {
        this.uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(this.uploadPath);
    }

    public String storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Image file is required");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new BadRequestException("Image size must not exceed 2 MB");
        }

        String originalFilename = file.getOriginalFilename();
        if (!StringUtils.hasText(originalFilename)
                || originalFilename.contains("..")
                || originalFilename.contains("/")
                || originalFilename.contains("\\")) {
            throw new BadRequestException("Invalid filename");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new BadRequestException("Only JPG and PNG images are allowed");
        }

        String extension = extractValidExtension(originalFilename);
        validateMagicBytes(file, extension);

        String generatedFilename = UUID.randomUUID() + extension;
        Path targetLocation = uploadPath.resolve(generatedFilename).normalize();
        if (!targetLocation.startsWith(uploadPath)) {
            throw new BadRequestException("Invalid storage path");
        }

        try (InputStream inputStream = file.getInputStream()) {
            Files.copy(inputStream, targetLocation, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store uploaded image", ex);
        }

        return "/uploads/" + generatedFilename;
    }

    private String extractValidExtension(String filename) {
        int dotIndex = filename.lastIndexOf('.');
        if (dotIndex < 0) {
            throw new BadRequestException("File must have a .jpg, .jpeg, or .png extension");
        }
        String ext = filename.substring(dotIndex).toLowerCase(Locale.ROOT);
        if (!ext.equals(".jpg") && !ext.equals(".jpeg") && !ext.equals(".png")) {
            throw new BadRequestException("Only .jpg, .jpeg, and .png files are allowed");
        }
        return ext.equals(".jpeg") ? ".jpg" : ext;
    }

    // Verify file header bytes so spoofed Content-Type headers are rejected.
    private void validateMagicBytes(MultipartFile file, String extension) {
        byte[] header = new byte[8];
        try (InputStream is = file.getInputStream()) {
            int read = is.read(header);
            if (extension.equals(".png")) {
                boolean isPng = read >= 8
                        && (header[0] & 0xFF) == 0x89
                        && header[1] == 0x50
                        && header[2] == 0x4E
                        && header[3] == 0x47
                        && header[4] == 0x0D
                        && header[5] == 0x0A
                        && header[6] == 0x1A
                        && header[7] == 0x0A;
                if (!isPng) {
                    throw new BadRequestException("File content is not a valid PNG image");
                }
            } else {
                boolean isJpeg = read >= 3
                        && (header[0] & 0xFF) == 0xFF
                        && (header[1] & 0xFF) == 0xD8
                        && (header[2] & 0xFF) == 0xFF;
                if (!isJpeg) {
                    throw new BadRequestException("File content is not a valid JPEG image");
                }
            }
        } catch (IOException ex) {
            throw new BadRequestException("Unable to read uploaded file");
        }
    }
}
